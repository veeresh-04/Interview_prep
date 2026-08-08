const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  HeadingLevel, AlignmentType, BorderStyle, WidthType, ShadingType,
  LevelFormat, PageNumber, Footer, PageBreak
} = require('docx');
const fs = require('fs');

// ── colour palette ────────────────────────────────────────────────────────────
const NAVY       = "1F4E79";
const BLUE       = "2E75B6";
const LIGHT_BLUE = "D6E4F0";
const DARK       = "1A1A1A";
const GREEN_BG   = "E2EFDA";
const ORANGE_BG  = "FCE4D6";
const YELLOW_BG  = "FFF2CC";
const GRAY_BG    = "F2F2F2";
const RED_BG     = "FCE4D6";

// ── border helpers ────────────────────────────────────────────────────────────
const border   = { style: BorderStyle.SINGLE, size: 1, color: "CCCCCC" };
const borders  = { top: border, bottom: border, left: border, right: border };
const noBorder = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };
const noBorders= { top: noBorder, bottom: noBorder, left: noBorder, right: noBorder };

// ── paragraph helpers ─────────────────────────────────────────────────────────
const h1 = text => new Paragraph({
  heading: HeadingLevel.HEADING_1,
  spacing: { before: 360, after: 160 },
  children: [new TextRun({ text, bold: true, size: 38, color: NAVY, font: "Arial" })]
});

const h2 = text => new Paragraph({
  heading: HeadingLevel.HEADING_2,
  spacing: { before: 280, after: 120 },
  border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: BLUE, space: 4 } },
  children: [new TextRun({ text, bold: true, size: 28, color: BLUE, font: "Arial" })]
});

const h3 = text => new Paragraph({
  heading: HeadingLevel.HEADING_3,
  spacing: { before: 200, after: 80 },
  children: [new TextRun({ text, bold: true, size: 24, color: DARK, font: "Arial" })]
});

const para = (text, opts = {}) => new Paragraph({
  spacing: { before: 80, after: 80 },
  children: [new TextRun({ text, size: 22, font: "Arial", color: DARK, ...opts })]
});

const bullet = (text, boldPrefix = null) => {
  const runs = [];
  if (boldPrefix) runs.push(new TextRun({ text: boldPrefix + ": ", bold: true, size: 22, font: "Arial", color: DARK }));
  runs.push(new TextRun({ text, size: 22, font: "Arial", color: DARK }));
  return new Paragraph({ numbering: { reference: "bullets", level: 0 }, spacing: { before: 60, after: 60 }, children: runs });
};

const subBullet = text => new Paragraph({
  numbering: { reference: "sub-bullets", level: 0 },
  spacing: { before: 40, after: 40 },
  children: [new TextRun({ text, size: 20, font: "Arial", color: DARK })]
});

const space = (before = 120) => new Paragraph({ spacing: { before, after: 0 }, children: [new TextRun("")] });

const code = text => new Paragraph({
  spacing: { before: 40, after: 40 },
  shading: { fill: "F0F0F0", type: ShadingType.CLEAR },
  children: [new TextRun({ text, font: "Courier New", size: 18, color: "333333" })]
});

// ── coloured info box ─────────────────────────────────────────────────────────
const infoBox = (lines, fill = LIGHT_BLUE) => new Table({
  width: { size: 9360, type: WidthType.DXA }, columnWidths: [9360],
  rows: [new TableRow({ children: [new TableCell({
    borders: noBorders,
    shading: { fill, type: ShadingType.CLEAR },
    margins: { top: 120, bottom: 120, left: 200, right: 200 },
    width: { size: 9360, type: WidthType.DXA },
    children: (Array.isArray(lines) ? lines : [lines]).map(l =>
      new Paragraph({ spacing: { before: 50, after: 50 },
        children: [new TextRun({ text: l, size: 21, font: "Arial", color: DARK })] })
    )
  })]})],
});

// ── Q&A block ─────────────────────────────────────────────────────────────────
const qaBlock = (q, answers) => new Table({
  width: { size: 9360, type: WidthType.DXA }, columnWidths: [9360],
  rows: [
    new TableRow({ children: [new TableCell({
      borders: noBorders,
      shading: { fill: NAVY, type: ShadingType.CLEAR },
      margins: { top: 100, bottom: 100, left: 160, right: 160 },
      width: { size: 9360, type: WidthType.DXA },
      children: [new Paragraph({ children: [new TextRun({ text: "Q: " + q, bold: true, size: 22, font: "Arial", color: "FFFFFF" })] })]
    })] }),
    new TableRow({ children: [new TableCell({
      borders,
      shading: { fill: "FAFAFA", type: ShadingType.CLEAR },
      margins: { top: 100, bottom: 100, left: 160, right: 160 },
      width: { size: 9360, type: WidthType.DXA },
      children: (Array.isArray(answers) ? answers : [answers]).map(a =>
        new Paragraph({ spacing: { before: 60, after: 60 }, children: [new TextRun({ text: a, size: 21, font: "Arial", color: DARK })] })
      )
    })] })
  ]
});

// ── generic table ─────────────────────────────────────────────────────────────
const makeTable = (headers, rows, colWidths) => {
  const headerRow = new TableRow({ children: headers.map((h, i) => new TableCell({
    borders, shading: { fill: BLUE, type: ShadingType.CLEAR },
    margins: { top: 80, bottom: 80, left: 120, right: 120 },
    width: { size: colWidths[i], type: WidthType.DXA },
    children: [new Paragraph({ children: [new TextRun({ text: h, bold: true, size: 21, font: "Arial", color: "FFFFFF" })] })]
  })) });
  const dataRows = rows.map((row, ri) => new TableRow({ children: row.map((cell, ci) => new TableCell({
    borders, shading: { fill: ri % 2 === 0 ? "FFFFFF" : "F5F9FF", type: ShadingType.CLEAR },
    margins: { top: 80, bottom: 80, left: 120, right: 120 },
    width: { size: colWidths[ci], type: WidthType.DXA },
    children: [new Paragraph({ children: [new TextRun({ text: cell, size: 20, font: "Arial", color: DARK })] })]
  })) }));
  return new Table({ width: { size: 9360, type: WidthType.DXA }, columnWidths: colWidths, rows: [headerRow, ...dataRows] });
};

// ═════════════════════════════════════════════════════════════════════════════
// DOCUMENT
// ═════════════════════════════════════════════════════════════════════════════
const doc = new Document({
  numbering: { config: [
    { reference: "bullets",
      levels: [{ level: 0, format: LevelFormat.BULLET, text: "\u2022", alignment: AlignmentType.LEFT,
        style: { paragraph: { indent: { left: 720, hanging: 360 } } } }] },
    { reference: "sub-bullets",
      levels: [{ level: 0, format: LevelFormat.BULLET, text: "\u25CB", alignment: AlignmentType.LEFT,
        style: { paragraph: { indent: { left: 1080, hanging: 360 } } } }] },
    { reference: "numbers",
      levels: [{ level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT,
        style: { paragraph: { indent: { left: 720, hanging: 360 } } } }] },
  ]},
  styles: {
    default: { document: { run: { font: "Arial", size: 22 } } },
    paragraphStyles: [
      { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { size: 38, bold: true, font: "Arial", color: NAVY },
        paragraph: { spacing: { before: 360, after: 160 }, outlineLevel: 0 } },
      { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { size: 28, bold: true, font: "Arial", color: BLUE },
        paragraph: { spacing: { before: 280, after: 120 }, outlineLevel: 1 } },
      { id: "Heading3", name: "Heading 3", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { size: 24, bold: true, font: "Arial", color: DARK },
        paragraph: { spacing: { before: 200, after: 80 }, outlineLevel: 2 } },
    ]
  },
  sections: [{
    properties: {
      page: { size: { width: 12240, height: 15840 }, margin: { top: 1080, right: 1080, bottom: 1080, left: 1080 } }
    },
    footers: { default: new Footer({ children: [new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({ text: "Veeresh  |  BigEndian Interview Prep  |  Page ", size: 18, font: "Arial", color: "888888" }),
        new TextRun({ children: [PageNumber.CURRENT], size: 18, font: "Arial", color: "888888" }),
      ]
    })] }) },

    children: [

      // ──────────────────────────────────────────────────────────────────────
      // COVER PAGE
      // ──────────────────────────────────────────────────────────────────────
      space(800),
      new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 0, after: 80 },
        children: [new TextRun({ text: "BigEndian Semiconductors", bold: true, size: 28, font: "Arial", color: BLUE })] }),
      new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 0, after: 80 },
        children: [new TextRun({ text: "Computer Science Intern", bold: true, size: 52, font: "Arial", color: NAVY })] }),
      new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 0, after: 80 },
        children: [new TextRun({ text: "Video Analytics & Network Camera Systems", bold: true, size: 32, font: "Arial", color: BLUE })] }),
      new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 0, after: 200 },
        border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: BLUE, space: 8 } },
        children: [new TextRun({ text: "Interview Preparation Guide", size: 26, font: "Arial", color: "555555" })] }),
      space(200),
      new Paragraph({ alignment: AlignmentType.CENTER,
        children: [new TextRun({ text: "Candidate: Veeresh", size: 24, font: "Arial", color: "555555" })] }),
      space(600),
      infoBox([
        "This guide covers everything you need for tomorrow:",
        "  \u2022  The domain: SoCs, network cameras, video streaming, analytics pipelines",
        "  \u2022  How your file transfer project connects to this role",
        "  \u2022  Technical Q&A mapped to the JD requirements",
        "  \u2022  HR & behavioural questions with strong answers",
        "  \u2022  Questions to ask the interviewer",
        "  \u2022  Things to say and things to avoid",
      ], LIGHT_BLUE),
      new Paragraph({ children: [new PageBreak()] }),

      // ──────────────────────────────────────────────────────────────────────
      // SECTION 1 — THE COMPANY & ROLE
      // ──────────────────────────────────────────────────────────────────────
      h1("1. The Company & Role — Know This Cold"),

      h2("1.1  What BigEndian Semiconductors Does"),
      para("BigEndian designs SoCs (System-on-Chips) for surveillance camera systems — the silicon inside IP cameras, NVRs, and edge AI devices. Their chips process video streams, run AI analytics (object detection, face recognition, event detection), and handle network communication — all on a single low-power chip."),
      space(80),
      infoBox([
        "SoC = System-on-Chip. One chip containing CPU + GPU/NPU + memory controller + network stack + video encoder/decoder.",
        "Example: The chip inside a Hikvision or Dahua IP camera is an SoC. Your internship works on software that runs on or interfaces with these chips."
      ], LIGHT_BLUE),
      space(),

      h2("1.2  What This Role Actually Is"),
      para("You will be working at the intersection of three areas:"),
      space(60),
      makeTable(
        ["Area", "What you will do", "Relevant to your project?"],
        [
          ["Network Camera Systems", "Camera hardware integration, RTSP/ONVIF protocols, video streaming pipelines", "YES — TCP sockets, async networking"],
          ["Video Analytics", "AI pipelines for object detection, tracking, metadata extraction", "YES — understanding data pipelines"],
          ["Technical Documentation", "Convert architecture diagrams into detailed design documents", "YES — your README and wire protocol docs"],
        ],
        [2800, 4000, 2560]
      ),
      space(),

      h2("1.3  Key Domain Terms to Know Before You Walk In"),
      makeTable(
        ["Term", "What it is", "One-line explanation"],
        [
          ["SoC", "System-on-Chip", "Single chip with CPU, memory, video encoder, network all integrated"],
          ["RTSP", "Real Time Streaming Protocol", "Protocol to stream live video from IP cameras — like HTTP but for video"],
          ["ONVIF", "Open Network Video Interface Forum", "Standard API that makes cameras from different vendors interoperable"],
          ["RTCP", "Real-Time Control Protocol", "Companion to RTSP — carries metadata, timing, QoS info alongside the stream"],
          ["RTP", "Real-Time Transport Protocol", "Carries the actual video/audio packets over UDP in a camera stream"],
          ["H.264 / H.265", "Video codecs", "Compression algorithms that reduce video file size; H.265 is 50% more efficient"],
          ["MJPEG", "Motion JPEG", "Older codec — sends each frame as a JPEG; used in low-end cameras"],
          ["NPU", "Neural Processing Unit", "Dedicated AI accelerator on the SoC — runs inference for object detection"],
          ["Edge AI", "AI running on device", "Running object detection on the camera chip itself, not in the cloud"],
          ["NVR", "Network Video Recorder", "Server that receives and stores streams from multiple IP cameras"],
          ["Metadata", "Data about video", "JSON/XML alongside the stream: timestamps, bounding boxes, object labels, GPS"],
          ["ONVIF Profile S", "Camera standard", "Covers streaming, PTZ control, events — the most common ONVIF profile"],
          ["GStreamer", "Media pipeline framework", "Python/C library to build video processing pipelines — decode, transform, encode"],
          ["OpenCV", "Computer vision library", "Python/C++ library for image processing, object detection, video capture"],
          ["YOLO", "Object detection model", "Real-time neural network for detecting objects in video frames"],
        ],
        [1800, 2200, 5360]
      ),
      space(),
      new Paragraph({ children: [new PageBreak()] }),

      // ──────────────────────────────────────────────────────────────────────
      // SECTION 2 — HOW YOUR PROJECT CONNECTS
      // ──────────────────────────────────────────────────────────────────────
      h1("2. How Your File Transfer Project Connects to This Role"),
      infoBox([
        "This is your strongest card. Your project is not just a coding challenge — it demonstrates",
        "exactly the networking, protocol design, and concurrency skills they need for camera systems."
      ], GREEN_BG),
      space(),

      h2("2.1  The Direct Connections"),
      makeTable(
        ["Your Project", "Maps to JD Requirement", "How to explain it"],
        [
          ["TCP sockets + async networking", "Network camera systems, data flow", "IP cameras stream over TCP/UDP — same socket concepts, same async patterns"],
          ["Binary wire protocol (opcodes, headers)", "Video streaming protocols, RTSP/RTP", "RTSP is a binary protocol with headers and opcodes — identical design thinking"],
          ["Chunked file transfer", "Video streaming (frames = chunks)", "Video streaming sends frames as chunks with sequence numbers — exactly what I built"],
          ["CRC32 per chunk + SHA-256 end-to-end", "Data integrity in streaming", "RTP uses sequence numbers and checksums for the same reason — packet integrity"],
          ["AsyncIO event loop, 100+ concurrent clients", "Concurrent camera streams", "An NVR handling 64 cameras is 64 concurrent streams — same concurrency model"],
          ["Sequence number reassembly", "Out-of-order packet handling", "RTP packets arrive out of order — receivers reorder by sequence number, same as my client"],
          ["Session isolation", "Multi-camera independence", "Each camera is an isolated session — one dropping frames must not affect others"],
          ["config.py single source of truth", "System configuration, SDKs", "Camera SDKs use config files for codec, bitrate, resolution — same pattern"],
          ["46 automated tests + pytest", "Prototyping, documentation", "Test-driven development with clear documentation — exactly what the JD asks for"],
        ],
        [2600, 2800, 3960]
      ),
      space(),

      h2("2.2  What to Say When They Ask 'Tell Me About Your Project'"),
      infoBox([
        "Do NOT just describe the project. Frame it in their domain language:",
        "",
        "Say this: 'I built a real-time multi-client file transfer system using AsyncIO and TCP sockets.",
        "The core challenge is identical to what you face with network camera systems — managing concurrent",
        "data streams, handling packet drops and corruption, reassembling out-of-order chunks using",
        "sequence numbers, and verifying integrity end-to-end. I handled 100 concurrent clients",
        "transferring 100 MB at 29 MB/s. The protocol design — binary headers, opcodes, CRC32 per",
        "chunk, SHA-256 file-level verification — is structurally similar to how RTP and RTSP work.",
        "I think that is why this role interested me — the problems are the same domain.'"
      ], YELLOW_BG),
      space(),
      new Paragraph({ children: [new PageBreak()] }),

      // ──────────────────────────────────────────────────────────────────────
      // SECTION 3 — DOMAIN KNOWLEDGE Q&A
      // ──────────────────────────────────────────────────────────────────────
      h1("3. Domain Knowledge — Questions & Answers"),
      h2("3.1  Network Cameras & Streaming"),
      space(60),

      qaBlock("What is RTSP and how does it work?", [
        "RTSP (Real Time Streaming Protocol) is a network protocol that controls the delivery of streaming media — think of it as the remote control for a video stream. It runs over TCP port 554 by default.",
        "",
        "The flow: Client sends DESCRIBE to get stream info, OPTIONS to check capabilities, SETUP to configure transport, then PLAY to start the stream. The actual video data travels separately over RTP (UDP), not over the RTSP TCP connection.",
        "",
        "For IP cameras, a typical RTSP URL looks like: rtsp://admin:password@192.168.1.100:554/stream1",
        "",
        "Connection to my project: RTSP is a binary protocol with message headers and opcodes — structurally similar to the wire protocol I designed with UPLOAD_REQUEST, CHUNK_DATA, and ACK/NACK opcodes."
      ]),
      space(100),

      qaBlock("What is ONVIF? Why does it matter for camera systems?", [
        "ONVIF (Open Network Video Interface Forum) is a global standard that defines how IP cameras, NVRs, and other security devices communicate with each other. Without it, a Hikvision camera would only work with Hikvision software.",
        "",
        "ONVIF exposes a SOAP/Web Services API. You can discover cameras on the network, query their capabilities, get stream URLs, control PTZ (pan-tilt-zoom), configure motion detection, and receive event notifications — all through a standardised API regardless of manufacturer.",
        "",
        "Key ONVIF profiles:",
        "  Profile S: Streaming, PTZ, events — most common",
        "  Profile T: Advanced streaming including H.265, metadata",
        "  Profile M: Metadata, analytics — relevant for AI pipelines",
        "",
        "Why it matters for this role: BigEndian's SoCs are inside cameras that need ONVIF compliance. Understanding ONVIF means you can write code that works with any camera, not just one vendor."
      ]),
      space(100),

      qaBlock("Explain RTP and why video uses UDP not TCP.", [
        "RTP (Real-Time Transport Protocol) carries the actual video and audio data. It runs over UDP, not TCP.",
        "",
        "Why UDP for video?",
        "  TCP guarantees delivery and retransmits lost packets. For video, a retransmitted packet that arrives 200ms late is worse than no packet at all — you would rather skip a frame than freeze the stream waiting for retransmission.",
        "  UDP drops lost packets and keeps going. The video decoder interpolates or skips the missing frame. The stream stays real-time.",
        "",
        "RTP adds to UDP: sequence numbers (detect packet loss and reorder), timestamps (synchronise audio and video), SSRC (identifies the stream source).",
        "",
        "RTCP (companion protocol) runs alongside RTP — sends QoS reports back to the sender: how many packets were lost, jitter, round-trip time. The sender adjusts bitrate accordingly.",
        "",
        "Connection to my project: my file transfer uses TCP because integrity matters more than latency — every byte must arrive. Video streaming flips that trade-off. Understanding when to use each is a key network engineering decision."
      ]),
      space(100),

      qaBlock("What is H.264 and what does a video encoder do on a SoC?", [
        "H.264 (also called AVC) is a video compression standard. Raw video at 1080p30 is about 3 Gbps. H.264 compresses it to 2-8 Mbps — a 400x reduction — while maintaining acceptable quality.",
        "",
        "How compression works at a high level:",
        "  I-frames (keyframes): full image, not referencing anything. Sent every ~30 frames.",
        "  P-frames: only the differences from the previous frame.",
        "  B-frames: differences from both previous and next frames.",
        "",
        "On a SoC, the video encoder is dedicated silicon (hardware accelerator), not software running on the CPU. It encodes in real-time at very low power. The CPU would never keep up encoding 1080p60 in software.",
        "",
        "H.265 (HEVC) achieves the same quality at half the bitrate. BigEndian's SoCs almost certainly support both — H.265 is the standard for modern cameras.",
        "",
        "Relevant to role: understanding encoder output (NAL units, I/P/B frames) is necessary for building analytics pipelines — you need to know when you have a full frame vs a delta frame."
      ]),
      space(100),

      qaBlock("What is an analytics pipeline for a surveillance camera?", [
        "An analytics pipeline takes the raw video stream and produces structured metadata — information about what is happening in the scene.",
        "",
        "A typical pipeline:",
        "  1. Ingest: receive RTSP stream, decode H.264 frames using hardware decoder or OpenCV/GStreamer",
        "  2. Pre-process: resize frame to model input size (e.g. 640x640), normalise pixel values",
        "  3. Inference: run object detection model (YOLO, MobileNet SSD) on the NPU",
        "  4. Post-process: apply NMS (non-max suppression), map class IDs to labels, compute confidence thresholds",
        "  5. Track: associate detected objects across frames using DeepSORT or ByteTrack",
        "  6. Metadata output: emit JSON with timestamp, bounding boxes, class labels, track IDs",
        "  7. Event detection: if a person enters a restricted zone → trigger alert",
        "",
        "Connection to my project: my transfer system has the same pipeline structure — ingest, validate, process (chunk), output (ACK/verified file). The design thinking is identical: data flows through stages, each stage has a clear contract."
      ]),
      space(100),

      new Paragraph({ children: [new PageBreak()] }),
      h2("3.2  Python & Prototyping"),
      space(60),

      qaBlock("How would you connect to an IP camera and read frames in Python?", [
        "Three approaches depending on the use case:",
        "",
        "1. OpenCV (simplest):",
        "   import cv2",
        "   cap = cv2.VideoCapture('rtsp://admin:password@192.168.1.100/stream1')",
        "   ret, frame = cap.read()  # frame is a numpy array (H, W, 3)",
        "",
        "2. GStreamer pipeline (production, hardware-accelerated):",
        "   pipeline = 'rtspsrc location=rtsp://... ! rtph264depay ! h264parse ! avdec_h264 ! videoconvert ! appsink'",
        "   cap = cv2.VideoCapture(pipeline, cv2.CAP_GSTREAMER)",
        "",
        "3. python-onvif-zeep (ONVIF API, camera control):",
        "   from onvif import ONVIFCamera",
        "   cam = ONVIFCamera('192.168.1.100', 80, 'admin', 'password')",
        "   media = cam.create_media_service()",
        "   profiles = media.GetProfiles()",
        "",
        "I would use OpenCV for a quick prototype, then move to GStreamer for a production pipeline to get hardware-accelerated decoding on the SoC's video engine."
      ]),
      space(100),

      qaBlock("How would you run object detection on a video stream?", [
        "Using YOLO with OpenCV or the ultralytics library:",
        "",
        "   from ultralytics import YOLO",
        "   import cv2",
        "",
        "   model = YOLO('yolov8n.pt')  # load model",
        "   cap = cv2.VideoCapture('rtsp://camera_url')",
        "",
        "   while True:",
        "       ret, frame = cap.read()",
        "       results = model(frame)          # run inference",
        "       boxes = results[0].boxes        # bounding boxes",
        "       for box in boxes:",
        "           cls = int(box.cls)          # class id",
        "           conf = float(box.conf)      # confidence",
        "           xyxy = box.xyxy[0].tolist() # coordinates",
        "           print(f'{model.names[cls]}: {conf:.2f}')",
        "",
        "On BigEndian's SoC with an NPU, you would convert the model to the chip's native format (TensorRT, OpenVINO, or their proprietary SDK) to run inference on the NPU instead of CPU — 10-100x faster with far lower power."
      ]),
      space(100),

      qaBlock("What is AsyncIO and when would you use it in a camera system?", [
        "AsyncIO is Python's built-in framework for writing concurrent code using a single-threaded event loop and coroutines (async/await). It handles thousands of concurrent I/O operations without OS threads.",
        "",
        "In a camera system, I would use AsyncIO for:",
        "  - Ingesting streams from 50+ cameras simultaneously (each camera is one coroutine)",
        "  - Handling ONVIF API calls to multiple cameras without blocking",
        "  - Publishing metadata to a message queue (MQTT, Kafka) asynchronously while still processing frames",
        "  - Maintaining WebSocket connections for live dashboard updates",
        "",
        "I built a direct example: my file transfer server handles 100+ concurrent clients with a single AsyncIO event loop — verified at 29 MB/s throughput. Replacing 'clients' with 'camera streams' is conceptually identical.",
        "",
        "When NOT to use AsyncIO: CPU-bound work like running inference. Inference blocks the event loop. For that, use run_in_executor() to offload to a thread pool, or use a process pool for true parallelism."
      ]),
      space(100),

      qaBlock("What is GStreamer and why is it used in camera systems?", [
        "GStreamer is an open-source multimedia pipeline framework. You build pipelines by chaining elements together — each element does one thing (decode, scale, detect, encode, transmit).",
        "",
        "A typical GStreamer pipeline for camera analytics:",
        "  rtspsrc → rtph264depay → h264parse → nvdec (GPU decode) → nvvideoconvert → nvinfer (TensorRT inference) → nvtracker → nvmsgconv → nvmsgbroker (send to Kafka)",
        "",
        "Why cameras use it:",
        "  Hardware acceleration: SoC vendors (NVIDIA Jetson, BigEndian) provide GStreamer plugins that use their hardware decoders and NPUs",
        "  Latency: optimised for real-time, sub-100ms end-to-end pipeline",
        "  Flexibility: swap any element without rewriting the rest",
        "",
        "Python binding: using Gst module, you can build and control GStreamer pipelines from Python — good for prototyping before moving to C for production.",
        "",
        "I have not used GStreamer directly yet, but I understand the pipeline architecture because I built a similar chunked data pipeline in my project — data flows through stages with clear interfaces between them."
      ]),
      space(100),

      new Paragraph({ children: [new PageBreak()] }),
      h2("3.3  AI & Analytics"),
      space(60),

      qaBlock("Explain object detection. What is YOLO?", [
        "Object detection locates and classifies objects in an image — outputs a list of bounding boxes, class labels, and confidence scores.",
        "",
        "YOLO (You Only Look Once) is a family of real-time object detection models. Unlike older two-stage detectors (R-CNN) that first propose regions then classify them, YOLO does it in one forward pass — hence the name.",
        "",
        "How it works at a high level:",
        "  1. Divide image into a grid (e.g. 20x20 cells)",
        "  2. Each cell predicts N bounding boxes with confidence scores",
        "  3. Each box predicts class probabilities",
        "  4. Apply NMS (Non-Max Suppression) to remove overlapping duplicates",
        "",
        "Output for surveillance: for each detected object → class (person/car/bag), confidence (0-1), bounding box (x, y, w, h), frame timestamp.",
        "",
        "YOLOv8 is the current standard. It runs at 30+ FPS on a GPU, or 10+ FPS on a modern NPU. BigEndian's SoC would have a dedicated NPU to run this without using CPU cycles."
      ]),
      space(100),

      qaBlock("What is the difference between detection, tracking, and recognition?", [
        "Detection: finds objects in a single frame. Output: 'there is a person at position (x,y,w,h) with 94% confidence'. No memory between frames.",
        "",
        "Tracking: follows the same object across multiple frames. Assigns a consistent ID. 'Person #3 was at (100,200) in frame 1 and is now at (110,205) in frame 2 — still Person #3.' Algorithms: DeepSORT, ByteTrack, SORT.",
        "",
        "Recognition: identifies WHO the person is, not just that there is a person. Requires a face/person database. Uses embedding models (FaceNet, ArcFace) to compare detected face to known faces.",
        "",
        "In a surveillance pipeline:",
        "  Detection runs every frame (or every other frame for efficiency)",
        "  Tracking maintains IDs across frames, handles occlusion, re-identification",
        "  Recognition runs when triggered — e.g. when a person enters a gate, compare face to access list",
        "",
        "Metadata output example: {frame: 4521, timestamp: '14:32:01.340', person_id: 3, bbox: [120,80,200,350], face_match: 'Employee_A', confidence: 0.97}"
      ]),
      space(100),

      qaBlock("What is metadata in the context of video analytics?", [
        "Metadata is structured data describing what is happening in the video — separate from the video stream itself.",
        "",
        "Types of metadata in camera systems:",
        "  Spatial: bounding boxes, zones, trajectories",
        "  Temporal: timestamps, frame numbers, event start/end times",
        "  Semantic: class labels (person, car, bag), attributes (colour, size)",
        "  Event: intrusion detected, loitering for >30s, crowd density exceeded threshold",
        "  System: camera ID, stream health, dropped frames, bitrate",
        "",
        "Format: typically JSON or XML, sent alongside the video stream or to a separate analytics server.",
        "",
        "ONVIF Profile M defines a standard metadata format for analytics events — so a camera from any manufacturer can send standardised object detection metadata to any NVR.",
        "",
        "Why it matters: the actual AI value comes from the metadata, not the video. Storing 30 days of 1080p video is expensive. Storing metadata (person X was at location Y at time Z) is cheap and queryable."
      ]),
      space(100),

      new Paragraph({ children: [new PageBreak()] }),

      // ──────────────────────────────────────────────────────────────────────
      // SECTION 4 — BEHAVIOURAL & HR
      // ──────────────────────────────────────────────────────────────────────
      h1("4. Behavioural & HR Questions"),
      h2("4.1  Questions About You"),
      space(60),

      qaBlock("Tell me about yourself.", [
        "Keep it under 90 seconds. Structure: Background → Skills → Project → Why this role.",
        "",
        "Say this: 'I am a fresh Computer Science graduate with a strong foundation in networking, systems programming, and Python. I enjoy building things that work at the protocol level — understanding exactly what bytes are on the wire.",
        "",
        "Most recently I built a real-time multi-client file transfer system as part of a coding challenge for BigEndian. It handles 100+ concurrent clients using AsyncIO and TCP, with a custom binary protocol, CRC32 per-chunk integrity, and end-to-end SHA-256 verification. I achieved 29 MB/s throughput with full retransmission logic for dropped and corrupted packets.",
        "",
        "This role excites me because video camera systems face the exact same core problems — concurrent data streams, packet loss, protocol design, real-time data pipelines. I want to work close to the hardware and build systems that process data at scale.'"
      ]),
      space(100),

      qaBlock("Why BigEndian? Why this role specifically?", [
        "Do NOT say 'for the PPO/full-time offer.' Even if that is part of it.",
        "",
        "Say this: 'BigEndian is working at a level I find genuinely interesting — the SoC level, where software meets silicon. Camera systems are everywhere and the problems are hard: real-time video, AI at the edge, bandwidth constraints, reliability requirements.",
        "",
        "This role specifically appeals to me because it touches all layers — from streaming protocols like RTSP and ONVIF, through analytics pipelines, up to system design and documentation. I do not want to be siloed in one layer. I want to understand how the whole system works, and this internship seems to offer exactly that.",
        "",
        "The fact that it leads to a PPO tells me BigEndian invests in people they hire — that matters to me.'"
      ]),
      space(100),

      qaBlock("Tell me about a technical challenge you faced and how you solved it.", [
        "Use the sync-drift bug from your project. This is a perfect answer.",
        "",
        "Say this: 'During load testing my file transfer system with 50 concurrent clients, I noticed that large files would sometimes fail with missing chunks — specific sequence numbers would never arrive even though the retransmission logic was running.",
        "",
        "I diagnosed it by adding detailed logging. The pattern: the server would retransmit chunk N, but by then the client's receive window had moved and it was waiting for N+1. The retransmitted N arrived but was silently discarded.",
        "",
        "The root cause was that my ACK/NACK messages did not carry an explicit sequence number. The server was positional — it assumed the client's state matched its own. Under concurrent load with network faults, they drifted apart.",
        "",
        "The fix: every ACK and NACK now carries the explicit seq_num of the chunk being acknowledged. The server only advances past chunk N when it receives ACK(seq_num == N). If it gets an ACK for a different number, it retransmits.",
        "",
        "This taught me that distributed protocol design requires explicit state in every message — never assume the other end has the same view of the world as you.'"
      ]),
      space(100),

      qaBlock("Are you comfortable working independently and taking ownership?", [
        "Do not just say yes. Give evidence.",
        "",
        "Say this: 'Yes. My project is the clearest example — I was given a problem statement and a deadline. No starter code, no guided steps. I designed the architecture from scratch: the wire protocol, the exception hierarchy, the simulation layer, the test strategy.",
        "",
        "I made real engineering decisions — changing chunk size from 1KB to 64KB when I discovered the performance problem, adding CRC32 to the chunk header when I realised corruption was going undetected, fixing the protocol bug after debugging it under load.",
        "",
        "I documented everything clearly — a full README with wire protocol diagrams, a bugs-fixed table, and 46 automated tests. That level of documentation is not something you do if you are waiting to be told what to do.'"
      ]),
      space(100),

      qaBlock("Where do you see yourself in 2-3 years?", [
        "Honest and role-aligned answer:",
        "",
        "Say this: 'I want to be the person on the team who understands the full stack — from how the camera firmware works, to the streaming protocol, to the analytics pipeline, to the system architecture. Not just one layer.",
        "",
        "In two to three years I want to be designing systems independently — contributing to architecture decisions, owning a component end-to-end, and ideally mentoring newer engineers the way I was supported in learning.",
        "",
        "The PPO path at BigEndian appeals to me specifically because it means this internship is the start of that journey, not a dead end.'"
      ]),
      space(100),

      new Paragraph({ children: [new PageBreak()] }),
      h2("4.2  Difficult Questions"),
      space(60),

      qaBlock("You are a fresh graduate. Why should we pick you over someone with experience?", [
        "Do not be defensive. Lean into it.",
        "",
        "Say this: 'Fresh does not mean unprepared. I built a real system — not a tutorial project — and debugged it under actual load. I found and fixed five bugs that only appeared under concurrent stress, not in a single-client test.",
        "",
        "What I bring that experience sometimes erases: I have no bad habits yet. I read documentation carefully, I write tests before assuming things work, and I am not going to say something is impossible because I tried it once before.",
        "",
        "What I lack in years I make up in rigour. Give me a specification and I will produce a working, tested, documented implementation. That is exactly what I did for the coding challenge you sent me.'"
      ]),
      space(100),

      qaBlock("You have not worked with RTSP, ONVIF, or GStreamer. Is that a problem?", [
        "Do not apologise. Reframe it.",
        "",
        "Say this: 'I have not used those specific tools yet, but I understand the problems they solve — because I solved analogous problems from scratch.",
        "",
        "RTSP is a binary protocol with opcodes, headers, and session control. I designed one of those. RTP uses sequence numbers for ordering and detects packet loss. I implemented that. ONVIF is a standardised API for device interoperability. I understand why standard protocols matter — I built my own.",
        "",
        "The gap is APIs and library syntax, not concepts. I can read the ONVIF specification, I can go through the GStreamer documentation, I can write a working RTSP client in Python in a day. The deeper networking and protocol understanding is already there.'"
      ]),
      space(100),

      new Paragraph({ children: [new PageBreak()] }),

      // ──────────────────────────────────────────────────────────────────────
      // SECTION 5 — QUESTIONS TO ASK THEM
      // ──────────────────────────────────────────────────────────────────────
      h1("5. Questions to Ask the Interviewer"),
      infoBox([
        "Always ask 2-3 questions. It shows genuine interest. Never ask about salary/leave in a first round.",
        "Pick the ones that feel most natural to you."
      ], LIGHT_BLUE),
      space(),

      h3("About the Work"),
      bullet("What does a typical week look like for this intern? What proportion is prototyping vs documentation vs testing?"),
      bullet("Which camera protocols does the team work with most — RTSP, ONVIF, or proprietary SDKs?"),
      bullet("What programming languages does the team primarily use? The JD mentions Python, Rust, and Go — which is most common day-to-day?"),
      bullet("What AI frameworks do you use for the analytics pipelines — PyTorch, TensorRT, ONNX Runtime?"),
      space(),

      h3("About Growth"),
      bullet("What would a successful intern look like at the end of the internship — what would they have built or contributed?"),
      bullet("How does the PPO conversion process work? What are the evaluation criteria?"),
      bullet("Are interns assigned a mentor, or do they work directly with the wider team?"),
      space(),

      h3("About the Team & Technology"),
      bullet("What is the biggest technical challenge the team is working on right now?"),
      bullet("How does the team balance work on hardware-dependent features vs software-only analytics?"),
      bullet("What does the hardware setup look like for development — do interns have access to physical camera hardware and SoC dev boards?"),
      space(),
      new Paragraph({ children: [new PageBreak()] }),

      // ──────────────────────────────────────────────────────────────────────
      // SECTION 6 — THINGS TO SAY & AVOID
      // ──────────────────────────────────────────────────────────────────────
      h1("6. Things to Say & Things to Avoid"),

      h2("6.1  Say These — Strong Phrases"),
      infoBox([
        "These phrases signal engineering maturity. Use them naturally, not as a script."
      ], GREEN_BG),
      space(80),
      bullet("'I designed the protocol from scratch — every byte on the wire is intentional.'"),
      bullet("'I found this bug under load, not in a unit test. That is when distributed systems show their real behaviour.'"),
      bullet("'The fix was not obvious at first. I had to log the exact sequence of events before I understood why it was happening.'"),
      bullet("'I do not know GStreamer yet, but I understand what it is solving — and I know how to learn a new framework fast.'"),
      bullet("'I prefer to understand the problem deeply before choosing a tool. Tools change, concepts do not.'"),
      bullet("'I wrote 46 tests not because I was asked to, but because untested code is just a guess that it works.'"),
      bullet("'The two-second timeout was mathematically guaranteed to cause the 213-second transfer time. Once I did the arithmetic, the fix was obvious.'"),
      space(),

      h2("6.2  Avoid These — Weak Phrases"),
      infoBox([
        "These make you sound unprepared or passive. Avoid them."
      ], RED_BG),
      space(80),
      bullet("'I am a quick learner.' — Everyone says this. Show it, do not claim it."),
      bullet("'I am not sure about that.' — Instead say: 'My understanding is X, but I would verify that.' Shows intellectual honesty without sounding clueless."),
      bullet("'I followed a tutorial for the networking part.' — You did not. You designed it from scratch."),
      bullet("'I do not have experience with cameras.' — Instead say: 'I have not worked with cameras directly, but the networking and protocol design experience transfers directly.'"),
      bullet("'Whatever the team uses, I am fine with.' — You have opinions. Show them."),
      bullet("'I built this for the assignment.' — Frame it as: 'I built this because the problem was interesting and the assignment gave me the structure to do it properly.'"),
      space(),

      h2("6.3  Body Language & Tone"),
      bullet("Slow down. When you know a topic well, you tend to rush. Slow sentences = confident engineer."),
      bullet("If you do not know something, say: 'I have not used that directly, but conceptually it is similar to X which I have built.' Never bluff."),
      bullet("When explaining your project, draw the architecture if there is a whiteboard. Server → Client, chunk flow, ACK/NACK — visual explanations are memorable."),
      bullet("Make eye contact with every interviewer if there is a panel, not just the person who asked."),
      space(),
      new Paragraph({ children: [new PageBreak()] }),

      // ──────────────────────────────────────────────────────────────────────
      // SECTION 7 — 60-MINUTE PREP PLAN
      // ──────────────────────────────────────────────────────────────────────
      h1("7. Tonight — 60-Minute Prep Plan"),
      infoBox([
        "Do not try to learn everything. Reinforce what you already know and fill the domain gaps."
      ], LIGHT_BLUE),
      space(),
      makeTable(
        ["Time", "What to do", "Goal"],
        [
          ["0-10 min",  "Read Section 1.3 (domain terms) out loud", "Internalise RTSP, ONVIF, RTP, NPU, metadata"],
          ["10-20 min", "Practise your 90-second 'Tell me about yourself' answer", "Smooth delivery, no um/uh"],
          ["20-30 min", "Practise explaining the seq_num bug and fix", "Confident technical storytelling"],
          ["30-40 min", "Read the 'How your project connects' table in Section 2", "Frame your project in camera domain language"],
          ["40-50 min", "Read the domain Q&A — RTSP, ONVIF, analytics pipeline", "Enough to speak confidently, not fake expertise"],
          ["50-60 min", "Pick 3 questions to ask the interviewer. Read Section 6.", "End strong, avoid weak phrases"],
        ],
        [1440, 4320, 3600]
      ),
      space(),
      infoBox([
        "Then stop. Get 8 hours of sleep. You have built a real system. You have done the work.",
        "Tomorrow you are explaining something you actually built — that is always easier than performing.",
        "",
        "Good luck, Veeresh."
      ], GREEN_BG),

    ]
  }]
});

Packer.toBuffer(doc).then(buf => {
    fs.writeFileSync("./BigEndian_Interview_Guide.docx", buf);
  console.log('Done');
});