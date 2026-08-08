# TARS Chat - Interview Preparation Guide

## Overview
TARS Chat is a real-time messaging application built with Next.js, Convex (backend-as-a-service), and Clerk (authentication). This document explains the implementation of three key features: **Groups**, **Voice Chat**, and **Encryption**.

---

## 1. GROUP CONVERSATIONS

### 1.1 Architecture Overview

**Database Schema** (`convex/schema.ts`):
```typescript
conversations: defineTable({
  participants: v.array(v.string()),      // Array of clerkIds
  isGroup: v.boolean(),                    // Flag: true for groups, false for 1-to-1
  groupName: v.optional(v.string()),       // Only present in group conversations
  lastMessageTime: v.number(),             // Timestamp for sorting
  encryptionKey: v.optional(v.string()),   // Shared encryption key (Base64)
})
```

### 1.2 Creating a Group

**Frontend** (`src/components/CreateGroupDialog.tsx`):
- User fills in group name
- Selects multiple members from available users
- Generates a shared encryption key
- Calls the backend mutation

**Backend Flow** (`convex/conversations.ts`):
```typescript
export const createGroupConversation = mutation({
  args: {
    creatorId: v.string(),           // Current user
    memberIds: v.array(v.string()),  // Selected members (excludes creator)
    groupName: v.string(),
    encryptionKey: v.string(),       // Pre-generated on client, Base64 encoded
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("conversations", {
      participants: [args.creatorId, ...args.memberIds],  // All members included
      isGroup: true,
      groupName: args.groupName,
      lastMessageTime: Date.now(),
      encryptionKey: args.encryptionKey,
    });
  },
});
```

**Key Points**:
- ✅ Creator is automatically included in participants
- ✅ All participants get the same encryption key
- ✅ Group name is optional but typically provided
- ✅ Uses `isGroup: true` flag to distinguish from 1-to-1 conversations

### 1.3 Retrieving Groups

**Backend Query** (`convex/conversations.ts`):
```typescript
export const getUserConversations = query({
  args: { userId: v.string() },
  handler: async (ctx, args) => {
    // Get all conversations sorted by last message time (DESC)
    const all = await ctx.db
      .query("conversations")
      .withIndex("by_last_message")
      .order("desc")
      .collect();

    // Filter: only conversations where user is a participant
    const userConvos = all.filter((c) => 
      c.participants.includes(args.userId)
    );

    // Enrich with last message, other participants, unread count
    return Promise.all(userConvos.map(async (convo) => {
      const lastMessage = await ctx.db.query("messages")...
      const otherParticipantIds = convo.participants.filter(p => p !== args.userId);
      const otherUsers = await Promise.all(
        otherParticipantIds.map(id => fetchUserDetails(id))
      );
      const unreadCount = calculateUnreadCount(convo, args.userId);
      
      return { ...convo, lastMessage, otherUsers, unreadCount };
    }));
  },
});
```

### 1.4 Group vs 1-to-1 Conversations

| Feature | 1-to-1 | Group |
|---------|--------|-------|
| Creation | `getOrCreateConversation` (automatic if doesn't exist) | `createGroupConversation` (manual creation) |
| Participants | Exactly 2 users | 2 or more users |
| `isGroup` flag | `false` | `true` |
| `groupName` | Not present | Present |
| Encryption Key | Per conversation | Shared among all members |
| Identification | Check `participants.length === 2` | Check `isGroup === true` |

### 1.5 Important Design Decisions

**Q: Why include creator in participants array?**
- All members (including creator) see the group in their inbox
- Simplifies filtering logic
- Ensures creator receives messages

**Q: How are new group members added?**
- Current implementation: Only at creation time
- Participants list is fixed after group creation
- No join/leave functionality in current version

**Q: What happens to messages when a user leaves?**
- Not implemented yet
- Messages remain, user just doesn't see the group

---

## 2. VOICE CHAT / AUDIO MESSAGES

### 2.1 Architecture Overview

Voice messages are **asynchronous audio** sent like regular messages, not real-time voice calls.

**Message Schema** for voice (`convex/schema.ts`):
```typescript
messages: defineTable({
  // ... other fields
  messageType: v.optional(v.string()),     // "text", "audio", or "image"
  audioStorageId: v.optional(v.id("_storage")),
  audioDuration: v.number(),               // In milliseconds
  isEncrypted: v.optional(v.boolean()),
})
```

### 2.2 Voice Recording Flow

**Component**: `src/components/VoiceRecorder.tsx`

**Step 1: Initialize Recording**
```typescript
const recorder = await createAudioRecorder();
await recorder.start();
setIsRecording(true);

// Track duration every 100ms
durationIntervalRef.current = setInterval(() => {
  setDuration(recorder.getDuration());
}, 100);
```

**Audio API Setup** (`src/lib/audioUtils.ts`):
```typescript
const stream = await navigator.mediaDevices.getUserMedia({
  audio: {
    echoCancellation: true,      // Remove echo
    noiseSuppression: true,       // Remove background noise
    autoGainControl: true,        // Auto volume adjustment
  },
});

const mediaRecorder = new MediaRecorder(stream, { mimeType });
```

**Step 2: Support Pause/Resume**
```typescript
const handlePauseResume = async () => {
  if (isPaused) {
    recorder.resume();
    // Restart duration tracking
  } else {
    recorder.pause();
    // Stop duration tracking
  }
};
```

**Step 3: Stop Recording**
```typescript
const blob = await recorder.stop();
const validation = validateAudioFile(blob);

if (validation.valid && blob.size > 0) {
  setRecordedBlob(blob);
  setDuration(finalDuration);  // Use tracked duration
}
```

### 2.3 Validation

**File Validation** (`src/lib/audioUtils.ts`):
```typescript
export function validateAudioFile(blob: Blob): { valid: boolean; error?: string } {
  // Check if blob is a valid audio type
  const validTypes = ['audio/webm', 'audio/ogg', 'audio/mp4', 'audio/mpeg'];
  
  if (!validTypes.includes(blob.type)) {
    return { valid: false, error: 'Invalid audio format' };
  }
  
  if (blob.size === 0) {
    return { valid: false, error: 'Recording is empty' };
  }
  
  return { valid: true };
}
```

### 2.4 Sending Voice Message

**Frontend**:
1. Record audio → get Blob
2. Upload blob to Convex storage (returns `storageId`)
3. Send message with metadata

**Backend** (`convex/messages.ts`):
```typescript
export const sendVoiceMessage = mutation({
  args: {
    conversationId: v.id("conversations"),
    senderId: v.string(),
    audioStorageId: v.id("_storage"),      // Reference to stored audio
    audioDuration: v.number(),             // In milliseconds
    replyToId: v.optional(v.id("messages")),
  },
  handler: async (ctx, args) => {
    // Validate duration (min 0ms, max 5 minutes = 300,000ms)
    if (args.audioDuration <= 0 || args.audioDuration > 300000) {
      throw new Error("Invalid audio duration");
    }

    const msgId = await ctx.db.insert("messages", {
      conversationId: args.conversationId,
      senderId: args.senderId,
      content: "",                          // Empty for audio
      audioStorageId: args.audioStorageId,
      audioDuration: args.audioDuration,
      messageType: "audio",
      isDeleted: false,
      reactions: [],
    });

    // Update last message time
    await ctx.db.patch(args.conversationId, {
      lastMessageTime: Date.now(),
    });

    return msgId;
  },
});
```

### 2.5 Playing Voice Message

**Steps**:
1. Retrieve audio from storage using `audioStorageId`
2. Create Audio element
3. Play on user click
4. Show playback controls (play/pause)

**Example**:
```typescript
const audioUrl = getStorageUrl(audioStorageId);
const audio = new Audio(audioUrl);
await audio.play();
```

### 2.6 Audio Recording - Browser Support

**Supported MIME Types** (in order of preference):
1. `audio/webm;codecs=opus` (Chrome, Firefox, Edge)
2. `audio/webm` (Fallback)
3. `audio/ogg;codecs=opus` (Firefox, Mobile)
4. `audio/mp4` (Safari)

**Detection**:
```typescript
export function getSupportedMimeType(): string {
  const types = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/ogg;codecs=opus',
    'audio/mp4',
  ];
  
  for (const type of types) {
    if (MediaRecorder.isTypeSupported(type)) {
      return type;
    }
  }
  return 'audio/webm';  // Default fallback
}
```

### 2.7 Key Design Decisions

**Q: Why store audio in Convex storage instead of inline?**
- Audio blobs are large (1MB+)
- Database is better for structured data
- Storage layer optimized for file handling
- Easier to scale and manage files

**Q: Why track duration manually?**
- `MediaRecorder` duration is unreliable
- Manual tracking via `Date.now()` is more accurate
- Duration validated before sending

**Q: Why validate audio before sending?**
- Browser compatibility issues
- Empty recordings can happen
- MIME type validation ensures playback works
- Durational validation prevents invalid messages

---

## 3. ENCRYPTION

### 3.1 Encryption Algorithm

**Library**: TweetNaCl.js (JavaScript implementation of libsodium)

**Algorithm**: XSalsa20-Poly1305
- **XSalsa20**: Stream cipher for encryption
- **Poly1305**: Authenticated encryption code (AEAD - Authenticated Encryption with Associated Data)
- **Security Level**: 256-bit (32 bytes) symmetric key

### 3.2 Encryption Components

**Key Generation** (`src/lib/encryption.ts`):
```typescript
export function generateEncryptionKey(): Uint8Array {
  return nacl.randomBytes(32);  // 256-bit cryptographically secure random
}
```

**Key Storage**:
- Generated on client-side when creating conversation
- Encoded to Base64 and sent to backend
- Stored in `conversations.encryptionKey` table
- All conversation participants receive the same key

### 3.3 Encrypting a Message

**Frontend**:
```typescript
import { encryptMessage, base64ToBytes } from "@/lib/encryption";

const { encryptedMessage, nonce } = encryptMessage(plaintext, encryptionKeyBase64);

// Send to backend
await sendEncryptedMessage({
  conversationId,
  senderId,
  encryptedContent: encryptedMessage,     // Encrypted data (Base64)
  nonce: nonce,                           // Random nonce (Base64)
});
```

**Encryption Implementation** (`src/lib/encryption.ts`):
```typescript
export function encryptMessage(message: string, keyBase64: string): {
  encryptedMessage: string;
  nonce: string;
} {
  const key = base64ToBytes(keyBase64);           // Convert key from Base64
  
  if (key.length !== 32) {
    throw new Error('Invalid key length. Expected 32 bytes.');
  }

  const messageBytes = new TextEncoder().encode(message);
  const nonce = nacl.randomBytes(24);             // 192-bit random nonce

  // Encrypt using XSalsa20-Poly1305
  const encryptedContent = nacl.secretbox(messageBytes, nonce, key);

  if (!encryptedContent) {
    throw new Error('Encryption failed');
  }

  return {
    encryptedMessage: bytesToBase64(encryptedContent),
    nonce: bytesToBase64(nonce),
  };
}
```

### 3.4 Backend Storage

**Message Schema**:
```typescript
messages: defineTable({
  conversationId: v.id("conversations"),
  senderId: v.string(),
  content: v.string(),                    // Empty if encrypted
  isEncrypted: v.boolean(),                // false for plain, true for encrypted
  encryptedContent: v.optional(v.string()),    // Only if encrypted
  encryptionNonce: v.optional(v.string()),    // Only if encrypted
  messageType: v.optional(v.string()),   // "text", "audio", "image"
  replyToId: v.optional(v.id("messages")),
})
```

**Backend Storage** (`convex/messages.ts`):
```typescript
export const sendEncryptedMessage = mutation({
  args: {
    conversationId: v.id("conversations"),
    senderId: v.string(),
    encryptedContent: v.string(),        // Pre-encrypted, Base64 encoded
    nonce: v.string(),                   // Base64 encoded
    replyToId: v.optional(v.id("messages")),
  },
  handler: async (ctx, args) => {
    const msgId = await ctx.db.insert("messages", {
      conversationId: args.conversationId,
      senderId: args.senderId,
      content: "",                        // Empty for encrypted
      encryptedContent: args.encryptedContent,
      encryptionNonce: args.nonce,
      isEncrypted: true,
      messageType: "text",
      isDeleted: false,
      reactions: [],
    });

    await ctx.db.patch(args.conversationId, {
      lastMessageTime: Date.now(),
    });

    return msgId;
  },
});
```

### 3.5 Decrypting a Message

**Frontend**:
```typescript
import { decryptMessage } from "@/lib/encryption";

const plaintext = decryptMessage(
  encryptedContent,    // Encrypted message (Base64)
  nonce,               // Nonce (Base64)
  encryptionKey        // Shared key (Base64)
);
```

**Decryption Implementation**:
```typescript
export function decryptMessage(
  encryptedMessageBase64: string,
  nonceBase64: string,
  keyBase64: string
): string {
  const key = base64ToBytes(keyBase64);
  const encryptedMessage = base64ToBytes(encryptedMessageBase64);
  const nonce = base64ToBytes(nonceBase64);

  // Validate sizes
  if (key.length !== 32) {
    throw new Error('Invalid key length. Expected 32 bytes.');
  }
  if (nonce.length !== 24) {
    throw new Error('Invalid nonce length. Expected 24 bytes.');
  }

  // Decrypt and verify authentication tag
  const decryptedBytes = nacl.secretbox.open(encryptedMessage, nonce, key);

  if (!decryptedBytes) {
    throw new Error('Decryption failed - authentication tag verification failed');
  }

  return new TextDecoder().decode(decryptedBytes);
}
```

### 3.6 Key Conversion Functions

**Base64 Conversion**:
```typescript
// Uint8Array → Base64 (for storage/transmission)
export function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

// Base64 → Uint8Array (for decryption)
export function base64ToBytes(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}
```

### 3.7 Encryption Workflow Diagram

```
CLIENT A                          BACKEND                         CLIENT B
---------                         -------                         --------

Conversation Created
- Generate random key
  (256-bit)
        ↓
  Convert to Base64
        ↓
  Send to backend
        ↓                    Store in database
                          (conversations table)
                                  ↓
                          [Key accessible to all
                           participants via
                           conversation query]
                                  ↓
Retrieve key from DB ← - - - - - - - - - - → Retrieve key from DB
        ↓                                           ↓
   User types "Hi"                          (waits for encrypted msg)
        ↓                                           ↓
encryptMessage("Hi")
- Create nonce (192-bit)
- Use XSalsa20-Poly1305
- Outputs: encrypted text +
  nonce (both Base64)
        ↓
Send encrypted message
to backend
        ↓
    Backend stores:
  - encryptedContent
  - encryptionNonce
  - isEncrypted: true
  - content: "" (empty)
        ↓
                          Query returns encrypted
                          message to Client B
                                  ↓
                        decryptMessage(
                          encryptedContent,
                          nonce,
                          key
                        )
                                  ↓
                        Display: "Hi"
```

### 3.8 Security Considerations

**Strengths** ✅:
- **256-bit symmetric encryption**: Secure against brute force
- **XSalsa20-Poly1305**: Authenticated encryption prevents tampering
- **Random nonce per message**: Prevents replay attacks
- **Client-side encryption**: Server never sees plaintext

**Current Limitations** ⚠️:
- **Shared key**: All participants can decrypt (trust-based)
- **Key in transit**: Sent over HTTPS, but in plaintext in DB
- **No forward secrecy**: Compromise of old key exposes all messages
- **No key rotation**: Same key for life of conversation

**Improvements for Production** 🔒:
- Implement **Diffie-Hellman key exchange** for 1-to-1 chats
- Add **key versioning** for rotation support
- Use **Signal Protocol** for end-to-end encryption
- Implement **Perfect Forward Secrecy (PFS)**

### 3.9 Key Design Questions

**Q: Why encrypt on client instead of server?**
- Server never handles plaintext
- Reduces attack surface
- User has full control of encryption
- Better privacy model

**Q: Why use Base64 encoding?**
- Binary data can't be stored directly in strings
- Base64 is text-safe and URL-safe
- Standard for JSON serialization of binary
- Reversible transformation

**Q: Why different nonce for each message?**
- **Nonce reuse = CATASTROPHIC**
- With same nonce + key, XSalsa20 becomes predictable
- Random nonce ensures security
- Similar to IV (Initialization Vector) in other ciphers

**Q: What if decryption fails?**
- **Authentication tag mismatch**: Message tampered or wrong key
- **Show error to user**: Message cannot be decrypted
- **Did not expose plaintext**: Integrity check prevents exposure

---

## 4. INTEGRATION: All Three Features Together

### 4.1 Creating an Encrypted Group

**Flow**:
```
1. User clicks "Create Group"
2. Dialog opens → Select members, enter name
3. Frontend generates encryption key
4. Call createGroupConversation with encrypted key
5. All members can now decrypt messages in this group
```

### 4.2 Sending Encrypted Voice Message in Group

**Flow**:
```
1. User records audio
2. Get Blob (audio file)
3. Upload to Convex storage → get audioStorageId
4. Encrypt message text (if any caption)
5. Send via sendVoiceMessage:
   {
     conversationId,
     audioStorageId,     // Where audio is stored
     audioDuration,      // 0-300000ms
     // encrypted caption (optional)
     isEncrypted: true,
     encryptedContent: "...",
     encryptionNonce: "..."
   }
6. Backend stores message
7. All group members retrieve + decrypt + play
```

### 4.3 Accessing Encryption Key for Decryption

**For Receivers**:
```typescript
// When loading conversation
const convo = await db.get(conversationId);
const encryptionKey = convo.encryptionKey;  // Base64 stored in DB

// When receiving message
if (message.isEncrypted) {
  const plaintext = decryptMessage(
    message.encryptedContent,
    message.encryptionNonce,
    encryptionKey
  );
}
```

---

## 5. Interview Q&A

### General Architecture

**Q: How do you differentiate between group and 1-to-1 conversations?**
A: Using the `isGroup` boolean flag in the conversations table. Additionally, you can check `groupName` existence or count of participants, but `isGroup` is the canonical source of truth.

**Q: How do users join an existing group?**
A: Currently not implemented. Groups are created with a fixed set of members. To add users, you'd need to:
- Add a new `addGroupMembers` mutation
- Validate the user isn't already a member
- Append to `participants` array
- Consider granular permissions (admin permissions)

---

### Voice Chat

**Q: Why didn't you implement real-time voice calls?**
A: Real-time voice/video requires:
- WebRTC signaling server
- STUN/TURN servers for NAT traversal
- Complex peer connection management
- Much higher infrastructure cost

Asynchronous voice messages are simpler, work offline, and suit a chat app better.

**Q: How do you handle audio files that fail validation?**
A: Show error to user: "Recording is invalid. Try recording again." Reset state and let user re-record. Failed recordings are not sent to backend.

**Q: What's the maximum voice message length?**
A: 5 minutes (300,000 milliseconds). Backend enforces this validation. For longer recordings, user would need to split into multiple messages.

**Q: How do you handle pause/resume during recording?**
A: Use `MediaRecorder.pause()` and `MediaRecorder.resume()` methods. Duration tracking continues across pause/resume (paused time is not counted).

---

### Encryption

**Q: What happens if the encryption key is compromised?**
A: All past and future messages in that conversation become readable. This is a fundamental limitation of symmetric encryption. Solutions:
- Rotate keys periodically
- Implement forward secrecy (impossible with symmetric key)
- Use asymmetric encryption for 1-to-1 chats (Signal Protocol)

**Q: Can the server read encrypted messages?**
A: No. The server only stores:
- `encryptedContent` (gibberish without key)
- `encryptionNonce` (useless without key)
- `isEncrypted` flag

The plaintext never reaches the server.

**Q: Why not encrypt on the server?**
A: 
- Server would need to decrypt to store plaintext
- Requires key management on server (security risk)
- Defeats the purpose of client-side encryption
- Client has better security isolation

**Q: What if I want different keys per message?**
A: Not necessary. The nonce already provides this randomness. However, for truly paranoid users, you could:
- Generate new key per message (computationally expensive)
- Implement ratcheting (Signal Protocol does this)
- Use forward secrecy mechanisms

**Q: Is Base64 encryption or just encoding?**
A: **Encoding only**. Base64 is NOT encryption—it's just a text representation of binary data. Anyone with Base64-encoded data can decode it. The actual security comes from using a proper encryption algorithm (XSalsa20-Poly1305 in this case).

---

### Database & Performance

**Q: How do you handle large groups with many messages?**
A: 
- Index on `by_conversation` for fast message querying
- Index on `by_last_message` for sorting conversations
- Only fetch necessary messages (pagination)
- Load old messages on-demand (infinite scroll)

**Q: What happens if a user changes their encryption key?**
A: Not implemented. Current design assumes encryption key is fixed for life of conversation. To support key rotation:
- Version the encryption key: `{ key, version, timestamp }`
- Decrypt with appropriate version
- Reencrypt messages during rotation

---

## 6. Common Interview Topics to Prepare

### 1. **Security**
- "Did you think about key distribution?"
- "What happens if the database is compromised?"
- "How do you prevent message tampering?"
- "Why XSalsa20-Poly1305 and not AES?"

**Your Answer Framework**:
- Acknowledge limitations
- Explain design tradeoffs
- Discuss how to improve
- Show knowledge of alternative approaches

### 2. **Scalability**
- "How would this work with 1M users?"
- "How do you optimize for large groups?"
- "What about persistent connections vs polling?"

**Your Answer**:
- Current design uses Convex queries (managed scaling)
- Real-time updates via Convex subscriptions
- Pagination for large message histories
- Indexing strategy for fast lookups

### 3. **Edge Cases**
- "What if decryption fails?"
- "How do you handle voice message corruption?"
- "What if browser doesn't support MediaRecorder?"

**Your Answer**:
- Graceful error handling with user-facing messages
- Validation before storing anything
- Feature detection and fallbacks

### 4. **Alternative Approaches**
- "Why not use WebRTC for real-time audio?"
- "Why not store encryption keys on client only?"
- "Why not use asymmetric encryption?"

**Your Answer**:
- Explain infrastructure requirements
- Discuss security/privacy tradeoffs
- Show understanding of when each approach is appropriate

---

## 7. Code References

### Key Files to Review

1. **Encryption Logic**: [src/lib/encryption.ts](src/lib/encryption.ts)
   - `generateEncryptionKey()` - Key generation
   - `encryptMessage()` - Encryption with nonce
   - `decryptMessage()` - Decryption with validation
   - `bytesToBase64()`, `base64ToBytes()` - Encoding

2. **Voice Recording**: [src/components/VoiceRecorder.tsx](src/components/VoiceRecorder.tsx)
   - Recording lifecycle (start, pause, resume, stop)
   - Duration tracking
   - Validation and error handling

3. **Audio Utilities**: [src/lib/audioUtils.ts](src/lib/audioUtils.ts)
   - `createAudioRecorder()` - Recorder initialization
   - `getSupportedMimeType()` - Browser compatibility
   - `validateAudioFile()` - Audio validation

4. **Backend Messages**: [convex/messages.ts](convex/messages.ts)
   - `sendMessage()` - Plain text
   - `sendEncryptedMessage()` - Encrypted text
   - `sendVoiceMessage()` - Audio with metadata

5. **Backend Conversations**: [convex/conversations.ts](convex/conversations.ts)
   - `createGroupConversation()` - Group creation
   - `getOrCreateConversation()` - 1-to-1 creation
   - `getUserConversations()` - Fetching with enrichment

6. **Group Dialog**: [src/components/CreateGroupDialog.tsx](src/components/CreateGroupDialog.tsx)
   - User selection UI
   - Key generation and encoding
   - Mutation invocation

7. **Database Schema**: [convex/schema.ts](convex/schema.ts)
   - Table definitions
   - Field types and relationships
   - Indexes for performance

---

## 8. Interview Presentation Tips

### Structure Your Answer

**For any feature question, follow this pattern:**

1. **What it does** (2 sentences)
2. **How it works** (architecture/flow)
3. **Key technical choices** (why this approach)
4. **Limitations** (be honest)
5. **How to improve** (show ambition)

### Example: "Explain encryption"

❌ **Bad**: "We use TweetNaCl to encrypt messages"

✅ **Good**: "We use XSalsa20-Poly1305 (authenticated encryption via TweetNaCl) to encrypt text messages on the client before sending to the server. A 256-bit key is generated and shared with all conversation participants. Each message gets a random nonce to prevent replay attacks. The server stores encrypted content but never sees plaintext. For production, we'd implement forward secrecy using Signal Protocol to limit damage if keys are compromised."

### Prepare Examples

Have ready:
- Code snippets you can explain line-by-line
- A sequence diagram you can draw (group creation, encryption flow)
- Known limitations you can discuss
- How you'd improve each feature

---

## 9. Quick Reference: Technical Specs

| Component | Technology | Key Details |
|-----------|-----------|-------------|
| **Encryption** | TweetNaCl.js | XSalsa20-Poly1305, 256-bit key, 24-byte nonce |
| **Voice Recording** | Web Audio API (MediaRecorder) | WebM/Opus preferred, echo cancellation enabled |
| **Storage** | Convex Files | For audio blobs, max 5 min duration |
| **Key Exchange** | Shared symmetric | All participants get same key (centralized) |
| **Audio Formats** | WebM, OGG, MP4, MP3 | Browser compatibility fallback chain |
| **Duration Tracking** | Manual (setInterval) | More reliable than MediaRecorder native |
| **Group Size** | Unlimited | All members decrypt with same key |
| **Indexes** | `by_conversation`, `by_last_message` | Query optimization |

---

## 10. Final Thoughts for Interview

1. **Be specific**: Reference actual file paths, function names, algorithms
2. **Show tradeoffs**: Every choice has pros and cons
3. **Think expansively**: Discuss what could be improved
4. **Be honest**: Say "I don't know, but here's how I'd approach it"
5. **Draw diagrams**: Visual communication is powerful
6. **Ask clarifying questions**: "Are you asking about real-time audio or async messages?"

Good luck with your interview! 🚀
