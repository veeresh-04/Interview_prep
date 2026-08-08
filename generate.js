const {
  Document, Packer, Paragraph, TextRun, HeadingLevel,
  AlignmentType, BorderStyle, ShadingType, LevelFormat,
  PageBreak
} = require('docx');
const fs = require('fs');

const MONO = "Courier New";
const SANS = "Arial";

function h1(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    children: [new TextRun({ text, bold: true, size: 32, font: SANS, color: "1F4E79" })],
    spacing: { before: 360, after: 120 }
  });
}

function h2(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    children: [new TextRun({ text, bold: true, size: 26, font: SANS, color: "2E75B6" })],
    spacing: { before: 240, after: 80 }
  });
}

function h3(text) {
  return new Paragraph({
    children: [new TextRun({ text, bold: true, size: 24, font: SANS, color: "404040" })],
    spacing: { before: 180, after: 60 }
  });
}

function label(text) {
  return new Paragraph({
    children: [new TextRun({ text, bold: true, size: 22, font: SANS })],
    spacing: { before: 120, after: 40 }
  });
}

function body(text) {
  return new Paragraph({
    children: [new TextRun({ text, size: 22, font: SANS })],
    spacing: { before: 0, after: 60 }
  });
}

function codeBlock(lines) {
  return lines.map((line, i) =>
    new Paragraph({
      children: [new TextRun({ text: line, font: MONO, size: 18, color: "1A1A1A" })],
      shading: { type: ShadingType.CLEAR, fill: "F2F2F2" },
      spacing: { before: i === 0 ? 80 : 0, after: i === lines.length - 1 ? 80 : 0 },
      indent: { left: 360 },
      border: i === 0 ? {
        top: { style: BorderStyle.SINGLE, size: 2, color: "AAAAAA" },
        left: { style: BorderStyle.SINGLE, size: 2, color: "AAAAAA" },
        right: { style: BorderStyle.SINGLE, size: 2, color: "AAAAAA" }
      } : i === lines.length - 1 ? {
        bottom: { style: BorderStyle.SINGLE, size: 2, color: "AAAAAA" },
        left: { style: BorderStyle.SINGLE, size: 2, color: "AAAAAA" },
        right: { style: BorderStyle.SINGLE, size: 2, color: "AAAAAA" }
      } : {
        left: { style: BorderStyle.SINGLE, size: 2, color: "AAAAAA" },
        right: { style: BorderStyle.SINGLE, size: 2, color: "AAAAAA" }
      }
    })
  );
}

function sep() {
  return new Paragraph({
    border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: "CCCCCC" } },
    spacing: { before: 160, after: 160 }
  });
}

function pageBreak() {
  return new Paragraph({ children: [new PageBreak()] });
}

// ─── Problem data ────────────────────────────────────────────────────────────

const problems = [

// ══════════════════════ SLIDING WINDOW ══════════════════════
{
  group: "Sliding Window",
  num: "#3",
  title: "Longest Substring Without Repeating Characters",
  difficulty: "Medium",
  description: "Given a string s, find the length of the longest substring without repeating characters.",
  example: `Input:  s = "abcabcbb"\nOutput: 3\nExplanation: "abc" is the answer.`,
  approach: "Use a sliding window with a hash set. Expand right pointer; if duplicate found, shrink from left until no duplicate.",
  complexity: "Time: O(n)  |  Space: O(min(n, charset))",
  code: [
    "int lengthOfLongestSubstring(string s) {",
    "    unordered_set<char> seen;",
    "    int left = 0, maxLen = 0;",
    "    for (int right = 0; right < s.size(); right++) {",
    "        while (seen.count(s[right]))",
    "            seen.erase(s[left++]);",
    "        seen.insert(s[right]);",
    "        maxLen = max(maxLen, right - left + 1);",
    "    }",
    "    return maxLen;",
    "}"
  ]
},
{
  group: "Sliding Window",
  num: "#76",
  title: "Minimum Window Substring",
  difficulty: "Hard",
  description: "Given strings s and t, return the minimum window substring of s such that every character in t is included. If none, return \"\".",
  example: `Input:  s = "ADOBECODEBANC", t = "ABC"\nOutput: "BANC"`,
  approach: "Maintain a frequency map for t. Use two pointers; expand right, then contract left when all chars are satisfied. Track minimum window.",
  complexity: "Time: O(|s| + |t|)  |  Space: O(|s| + |t|)",
  code: [
    "string minWindow(string s, string t) {",
    "    unordered_map<char,int> need, have;",
    "    for (char c : t) need[c]++;",
    "    int formed = 0, required = need.size();",
    "    int l = 0, minLen = INT_MAX, start = 0;",
    "    for (int r = 0; r < s.size(); r++) {",
    "        char c = s[r];",
    "        have[c]++;",
    "        if (need.count(c) && have[c] == need[c]) formed++;",
    "        while (formed == required) {",
    "            if (r - l + 1 < minLen) { minLen = r - l + 1; start = l; }",
    "            have[s[l]]--;",
    "            if (need.count(s[l]) && have[s[l]] < need[s[l]]) formed--;",
    "            l++;",
    "        }",
    "    }",
    "    return minLen == INT_MAX ? \"\" : s.substr(start, minLen);",
    "}"
  ]
},
{
  group: "Sliding Window",
  num: "#424",
  title: "Longest Repeating Character Replacement",
  difficulty: "Medium",
  description: "Given a string s and integer k, return the length of the longest substring that can be made of one repeating character by replacing at most k characters.",
  example: `Input:  s = "AABABBA", k = 1\nOutput: 4\nExplanation: Replace one 'B' -> "AABBBBA" or similar.`,
  approach: "Sliding window; track max frequency character in window. If (window size - maxFreq) > k, shrink left.",
  complexity: "Time: O(n)  |  Space: O(1)",
  code: [
    "int characterReplacement(string s, int k) {",
    "    unordered_map<char,int> count;",
    "    int left = 0, maxFreq = 0, result = 0;",
    "    for (int right = 0; right < s.size(); right++) {",
    "        count[s[right]]++;",
    "        maxFreq = max(maxFreq, count[s[right]]);",
    "        while ((right - left + 1) - maxFreq > k) {",
    "            count[s[left]]--;",
    "            left++;",
    "        }",
    "        result = max(result, right - left + 1);",
    "    }",
    "    return result;",
    "}"
  ]
},
{
  group: "Sliding Window",
  num: "#904",
  title: "Fruit Into Baskets",
  difficulty: "Medium",
  description: "You have two baskets, each holding one type of fruit. Pick the maximum number of fruits from a contiguous subarray using at most 2 distinct types.",
  example: `Input:  fruits = [1,2,1,2,3]\nOutput: 4\nExplanation: [1,2,1,2] uses types 1 and 2.`,
  approach: "Sliding window with a frequency map; maintain at most 2 distinct fruit types. Shrink window when 3rd type appears.",
  complexity: "Time: O(n)  |  Space: O(1)",
  code: [
    "int totalFruit(vector<int>& fruits) {",
    "    unordered_map<int,int> basket;",
    "    int left = 0, result = 0;",
    "    for (int right = 0; right < fruits.size(); right++) {",
    "        basket[fruits[right]]++;",
    "        while (basket.size() > 2) {",
    "            basket[fruits[left]]--;",
    "            if (basket[fruits[left]] == 0)",
    "                basket.erase(fruits[left]);",
    "            left++;",
    "        }",
    "        result = max(result, right - left + 1);",
    "    }",
    "    return result;",
    "}"
  ]
},

// ══════════════════════ TWO POINTERS ══════════════════════
{
  group: "Two Pointers",
  num: "#11",
  title: "Container With Most Water",
  difficulty: "Medium",
  description: "Given n heights, find two lines that together with the x-axis form a container that holds the most water.",
  example: `Input:  height = [1,8,6,2,5,4,8,3,7]\nOutput: 49`,
  approach: "Use left and right pointers. Area = min(h[l], h[r]) * (r - l). Move the pointer with smaller height inward.",
  complexity: "Time: O(n)  |  Space: O(1)",
  code: [
    "int maxArea(vector<int>& height) {",
    "    int left = 0, right = height.size()-1, maxWater = 0;",
    "    while (left < right) {",
    "        maxWater = max(maxWater,",
    "            min(height[left], height[right]) * (right - left));",
    "        if (height[left] < height[right]) left++;",
    "        else right--;",
    "    }",
    "    return maxWater;",
    "}"
  ]
},
{
  group: "Two Pointers",
  num: "#15",
  title: "3Sum",
  difficulty: "Medium",
  description: "Given an integer array nums, return all unique triplets [nums[i], nums[j], nums[k]] such that i != j != k and nums[i]+nums[j]+nums[k] == 0.",
  example: `Input:  nums = [-1,0,1,2,-1,-4]\nOutput: [[-1,-1,2],[-1,0,1]]`,
  approach: "Sort array. Fix one element, use two pointers for the remaining pair. Skip duplicates carefully.",
  complexity: "Time: O(n²)  |  Space: O(1) excluding output",
  code: [
    "vector<vector<int>> threeSum(vector<int>& nums) {",
    "    sort(nums.begin(), nums.end());",
    "    vector<vector<int>> res;",
    "    for (int i = 0; i < (int)nums.size()-2; i++) {",
    "        if (i > 0 && nums[i] == nums[i-1]) continue;",
    "        int l = i+1, r = nums.size()-1;",
    "        while (l < r) {",
    "            int sum = nums[i]+nums[l]+nums[r];",
    "            if (sum == 0) {",
    "                res.push_back({nums[i],nums[l],nums[r]});",
    "                while (l < r && nums[l]==nums[l+1]) l++;",
    "                while (l < r && nums[r]==nums[r-1]) r--;",
    "                l++; r--;",
    "            } else if (sum < 0) l++;",
    "            else r--;",
    "        }",
    "    }",
    "    return res;",
    "}"
  ]
},
{
  group: "Two Pointers",
  num: "#167",
  title: "Two Sum II – Input Array Is Sorted",
  difficulty: "Medium",
  description: "Given a 1-indexed sorted array of integers, find two numbers that add up to target. Return their indices.",
  example: `Input:  numbers = [2,7,11,15], target = 9\nOutput: [1,2]`,
  approach: "Two pointers from both ends. If sum < target, move left pointer right; if sum > target, move right pointer left.",
  complexity: "Time: O(n)  |  Space: O(1)",
  code: [
    "vector<int> twoSum(vector<int>& numbers, int target) {",
    "    int l = 0, r = numbers.size()-1;",
    "    while (l < r) {",
    "        int sum = numbers[l] + numbers[r];",
    "        if (sum == target) return {l+1, r+1};",
    "        else if (sum < target) l++;",
    "        else r--;",
    "    }",
    "    return {};",
    "}"
  ]
},
{
  group: "Two Pointers",
  num: "#42",
  title: "Trapping Rain Water",
  difficulty: "Hard",
  description: "Given n non-negative integers representing an elevation map, compute how much water it can trap after raining.",
  example: `Input:  height = [0,1,0,2,1,0,1,3,2,1,2,1]\nOutput: 6`,
  approach: "Two pointers with leftMax / rightMax tracking. At each step, the side with smaller max determines the water trapped at that position.",
  complexity: "Time: O(n)  |  Space: O(1)",
  code: [
    "int trap(vector<int>& height) {",
    "    int l = 0, r = height.size()-1;",
    "    int leftMax = 0, rightMax = 0, water = 0;",
    "    while (l < r) {",
    "        if (height[l] <= height[r]) {",
    "            leftMax = max(leftMax, height[l]);",
    "            water += leftMax - height[l];",
    "            l++;",
    "        } else {",
    "            rightMax = max(rightMax, height[r]);",
    "            water += rightMax - height[r];",
    "            r--;",
    "        }",
    "    }",
    "    return water;",
    "}"
  ]
},

// ══════════════════════ BINARY SEARCH ══════════════════════
{
  group: "Binary Search",
  num: "#33",
  title: "Search in Rotated Sorted Array",
  difficulty: "Medium",
  description: "Given a rotated sorted array and a target, return its index or -1 if not found.",
  example: `Input:  nums = [4,5,6,7,0,1,2], target = 0\nOutput: 4`,
  approach: "Binary search; determine which half is sorted. If target lies in sorted half, search there; else search the other.",
  complexity: "Time: O(log n)  |  Space: O(1)",
  code: [
    "int search(vector<int>& nums, int target) {",
    "    int l = 0, r = nums.size()-1;",
    "    while (l <= r) {",
    "        int mid = l + (r-l)/2;",
    "        if (nums[mid] == target) return mid;",
    "        if (nums[l] <= nums[mid]) {",
    "            if (nums[l] <= target && target < nums[mid]) r = mid-1;",
    "            else l = mid+1;",
    "        } else {",
    "            if (nums[mid] < target && target <= nums[r]) l = mid+1;",
    "            else r = mid-1;",
    "        }",
    "    }",
    "    return -1;",
    "}"
  ]
},
{
  group: "Binary Search",
  num: "#153",
  title: "Find Minimum in Rotated Sorted Array",
  difficulty: "Medium",
  description: "Find the minimum element in a rotated sorted array (unique elements).",
  example: `Input:  nums = [3,4,5,1,2]\nOutput: 1`,
  approach: "Binary search; if mid > right, minimum is in right half. Otherwise minimum is in left half (including mid).",
  complexity: "Time: O(log n)  |  Space: O(1)",
  code: [
    "int findMin(vector<int>& nums) {",
    "    int l = 0, r = nums.size()-1;",
    "    while (l < r) {",
    "        int mid = l + (r-l)/2;",
    "        if (nums[mid] > nums[r]) l = mid+1;",
    "        else r = mid;",
    "    }",
    "    return nums[l];",
    "}"
  ]
},
{
  group: "Binary Search",
  num: "#875",
  title: "Koko Eating Bananas",
  difficulty: "Medium",
  description: "Koko eats at speed k bananas/hour. She has h hours. Return minimum k so she can finish all piles.",
  example: `Input:  piles = [3,6,7,11], h = 8\nOutput: 4`,
  approach: "Binary search on the speed k from 1 to max(piles). Check if current speed allows finishing in h hours.",
  complexity: "Time: O(n log m) where m = max pile  |  Space: O(1)",
  code: [
    "int minEatingSpeed(vector<int>& piles, int h) {",
    "    int l = 1, r = *max_element(piles.begin(), piles.end());",
    "    while (l < r) {",
    "        int mid = l + (r-l)/2;",
    "        long hours = 0;",
    "        for (int p : piles) hours += (p + mid - 1) / mid;",
    "        if (hours <= h) r = mid;",
    "        else l = mid+1;",
    "    }",
    "    return l;",
    "}"
  ]
},
{
  group: "Binary Search",
  num: "#1011",
  title: "Capacity To Ship Packages Within D Days",
  difficulty: "Medium",
  description: "Return the minimum weight capacity of a ship to ship all packages within d days (order must be maintained).",
  example: `Input:  weights = [1,2,3,4,5,6,7,8,9,10], days = 5\nOutput: 15`,
  approach: "Binary search on capacity from max(weights) to sum(weights). Check feasibility with greedy simulation.",
  complexity: "Time: O(n log(sum))  |  Space: O(1)",
  code: [
    "int shipWithinDays(vector<int>& weights, int days) {",
    "    int l = *max_element(weights.begin(), weights.end());",
    "    int r = accumulate(weights.begin(), weights.end(), 0);",
    "    while (l < r) {",
    "        int mid = l + (r-l)/2, needed = 1, curr = 0;",
    "        for (int w : weights) {",
    "            if (curr + w > mid) { needed++; curr = 0; }",
    "            curr += w;",
    "        }",
    "        if (needed <= days) r = mid;",
    "        else l = mid+1;",
    "    }",
    "    return l;",
    "}"
  ]
},

// ══════════════════════ HASHING + PREFIX ══════════════════════
{
  group: "Hashing + Prefix",
  num: "#1",
  title: "Two Sum",
  difficulty: "Easy",
  description: "Given an array of integers and a target, return indices of the two numbers that add up to target.",
  example: `Input:  nums = [2,7,11,15], target = 9\nOutput: [0,1]`,
  approach: "Store each number's index in a hash map. For each element, check if (target - nums[i]) exists in the map.",
  complexity: "Time: O(n)  |  Space: O(n)",
  code: [
    "vector<int> twoSum(vector<int>& nums, int target) {",
    "    unordered_map<int,int> map;",
    "    for (int i = 0; i < nums.size(); i++) {",
    "        int comp = target - nums[i];",
    "        if (map.count(comp)) return {map[comp], i};",
    "        map[nums[i]] = i;",
    "    }",
    "    return {};",
    "}"
  ]
},
{
  group: "Hashing + Prefix",
  num: "#49",
  title: "Group Anagrams",
  difficulty: "Medium",
  description: "Given an array of strings, group the anagrams together.",
  example: `Input:  strs = ["eat","tea","tan","ate","nat","bat"]\nOutput: [["bat"],["nat","tan"],["ate","eat","tea"]]`,
  approach: "Sort each string to form a canonical key; group strings by their sorted key in a hash map.",
  complexity: "Time: O(n·k·log k) where k = max string length  |  Space: O(nk)",
  code: [
    "vector<vector<string>> groupAnagrams(vector<string>& strs) {",
    "    unordered_map<string, vector<string>> map;",
    "    for (auto& s : strs) {",
    "        string key = s;",
    "        sort(key.begin(), key.end());",
    "        map[key].push_back(s);",
    "    }",
    "    vector<vector<string>> res;",
    "    for (auto& [k,v] : map) res.push_back(v);",
    "    return res;",
    "}"
  ]
},
{
  group: "Hashing + Prefix",
  num: "#560",
  title: "Subarray Sum Equals K",
  difficulty: "Medium",
  description: "Given an array of integers nums and an integer k, return the total number of continuous subarrays whose sum equals k.",
  example: `Input:  nums = [1,1,1], k = 2\nOutput: 2`,
  approach: "Use prefix sum + hash map. For each prefix sum, check how many previous prefix sums equal (current - k).",
  complexity: "Time: O(n)  |  Space: O(n)",
  code: [
    "int subarraySum(vector<int>& nums, int k) {",
    "    unordered_map<int,int> prefixCount;",
    "    prefixCount[0] = 1;",
    "    int sum = 0, count = 0;",
    "    for (int n : nums) {",
    "        sum += n;",
    "        count += prefixCount[sum - k];",
    "        prefixCount[sum]++;",
    "    }",
    "    return count;",
    "}"
  ]
},
{
  group: "Hashing + Prefix",
  num: "#128",
  title: "Longest Consecutive Sequence",
  difficulty: "Medium",
  description: "Given an unsorted array, return the length of the longest consecutive elements sequence. Must run in O(n).",
  example: `Input:  nums = [100,4,200,1,3,2]\nOutput: 4  (sequence: 1,2,3,4)`,
  approach: "Insert all nums into a hash set. For each number that is the start of a sequence (num-1 not in set), count consecutive length.",
  complexity: "Time: O(n)  |  Space: O(n)",
  code: [
    "int longestConsecutive(vector<int>& nums) {",
    "    unordered_set<int> s(nums.begin(), nums.end());",
    "    int best = 0;",
    "    for (int n : s) {",
    "        if (!s.count(n-1)) {",
    "            int len = 1;",
    "            while (s.count(n+len)) len++;",
    "            best = max(best, len);",
    "        }",
    "    }",
    "    return best;",
    "}"
  ]
},

// ══════════════════════ MONOTONIC STACK ══════════════════════
{
  group: "Monotonic Stack",
  num: "#739",
  title: "Daily Temperatures",
  difficulty: "Medium",
  description: "Given temperatures, return an array answer where answer[i] is the number of days until a warmer temperature. If none, answer[i] = 0.",
  example: `Input:  temperatures = [73,74,75,71,69,72,76,73]\nOutput: [1,1,4,2,1,1,0,0]`,
  approach: "Use a monotonic decreasing stack of indices. When a warmer day is found, pop and compute differences.",
  complexity: "Time: O(n)  |  Space: O(n)",
  code: [
    "vector<int> dailyTemperatures(vector<int>& T) {",
    "    int n = T.size();",
    "    vector<int> ans(n, 0);",
    "    stack<int> st;",
    "    for (int i = 0; i < n; i++) {",
    "        while (!st.empty() && T[i] > T[st.top()]) {",
    "            int j = st.top(); st.pop();",
    "            ans[j] = i - j;",
    "        }",
    "        st.push(i);",
    "    }",
    "    return ans;",
    "}"
  ]
},
{
  group: "Monotonic Stack",
  num: "#503",
  title: "Next Greater Element II",
  difficulty: "Medium",
  description: "Given a circular integer array, return the next greater number for every element. If none, return -1.",
  example: `Input:  nums = [1,2,1]\nOutput: [2,-1,2]`,
  approach: "Iterate array twice (simulate circular). Use monotonic stack to track indices awaiting their next greater element.",
  complexity: "Time: O(n)  |  Space: O(n)",
  code: [
    "vector<int> nextGreaterElements(vector<int>& nums) {",
    "    int n = nums.size();",
    "    vector<int> res(n, -1);",
    "    stack<int> st;",
    "    for (int i = 0; i < 2*n; i++) {",
    "        while (!st.empty() && nums[i%n] > nums[st.top()]) {",
    "            res[st.top()] = nums[i%n];",
    "            st.pop();",
    "        }",
    "        if (i < n) st.push(i);",
    "    }",
    "    return res;",
    "}"
  ]
},
{
  group: "Monotonic Stack",
  num: "#84",
  title: "Largest Rectangle in Histogram",
  difficulty: "Hard",
  description: "Given an array of bar heights, find the area of the largest rectangle in the histogram.",
  example: `Input:  heights = [2,1,5,6,2,3]\nOutput: 10`,
  approach: "Monotonic increasing stack. For each bar, pop shorter bars and compute area using the popped bar as the shortest.",
  complexity: "Time: O(n)  |  Space: O(n)",
  code: [
    "int largestRectangleArea(vector<int>& heights) {",
    "    stack<int> st;",
    "    int maxArea = 0;",
    "    heights.push_back(0);",
    "    for (int i = 0; i < heights.size(); i++) {",
    "        while (!st.empty() && heights[i] < heights[st.top()]) {",
    "            int h = heights[st.top()]; st.pop();",
    "            int w = st.empty() ? i : i - st.top() - 1;",
    "            maxArea = max(maxArea, h * w);",
    "        }",
    "        st.push(i);",
    "    }",
    "    return maxArea;",
    "}"
  ]
},
{
  group: "Monotonic Stack",
  num: "#901",
  title: "Online Stock Span",
  difficulty: "Medium",
  description: "Design a class that collects daily prices and returns the span (how many consecutive days the price was ≤ today's price).",
  example: `Input:  [100,80,60,70,60,75,85]\nOutput: [1,1,1,2,1,4,6]`,
  approach: "Use a stack of (price, span) pairs. When current price >= stack top price, accumulate its span and pop.",
  complexity: "Time: O(1) amortized  |  Space: O(n)",
  code: [
    "class StockSpanner {",
    "    stack<pair<int,int>> st; // {price, span}",
    "public:",
    "    int next(int price) {",
    "        int span = 1;",
    "        while (!st.empty() && st.top().first <= price) {",
    "            span += st.top().second;",
    "            st.pop();",
    "        }",
    "        st.push({price, span});",
    "        return span;",
    "    }",
    "};"
  ]
},

// ══════════════════════ HEAP (TOP K) ══════════════════════
{
  group: "Heap (Top K)",
  num: "#215",
  title: "Kth Largest Element in an Array",
  difficulty: "Medium",
  description: "Given an integer array nums and an integer k, return the kth largest element.",
  example: `Input:  nums = [3,2,1,5,6,4], k = 2\nOutput: 5`,
  approach: "Maintain a min-heap of size k. The top of the heap after processing all elements is the kth largest.",
  complexity: "Time: O(n log k)  |  Space: O(k)",
  code: [
    "int findKthLargest(vector<int>& nums, int k) {",
    "    priority_queue<int, vector<int>, greater<int>> minHeap;",
    "    for (int n : nums) {",
    "        minHeap.push(n);",
    "        if (minHeap.size() > k) minHeap.pop();",
    "    }",
    "    return minHeap.top();",
    "}"
  ]
},
{
  group: "Heap (Top K)",
  num: "#347",
  title: "Top K Frequent Elements",
  difficulty: "Medium",
  description: "Given an integer array nums and an integer k, return the k most frequent elements.",
  example: `Input:  nums = [1,1,1,2,2,3], k = 2\nOutput: [1,2]`,
  approach: "Count frequencies with a hash map, then use a min-heap of size k to track top k elements by frequency.",
  complexity: "Time: O(n log k)  |  Space: O(n)",
  code: [
    "vector<int> topKFrequent(vector<int>& nums, int k) {",
    "    unordered_map<int,int> freq;",
    "    for (int n : nums) freq[n]++;",
    "    priority_queue<pair<int,int>, vector<pair<int,int>>, greater<>> minH;",
    "    for (auto& [val, cnt] : freq) {",
    "        minH.push({cnt, val});",
    "        if (minH.size() > k) minH.pop();",
    "    }",
    "    vector<int> res;",
    "    while (!minH.empty()) { res.push_back(minH.top().second); minH.pop(); }",
    "    return res;",
    "}"
  ]
},
{
  group: "Heap (Top K)",
  num: "#973",
  title: "K Closest Points to Origin",
  difficulty: "Medium",
  description: "Given an array of points, return the k closest points to the origin (0, 0).",
  example: `Input:  points = [[1,3],[-2,2]], k = 1\nOutput: [[-2,2]]`,
  approach: "Use a max-heap of size k based on squared distance. When heap exceeds k, pop the farthest point.",
  complexity: "Time: O(n log k)  |  Space: O(k)",
  code: [
    "vector<vector<int>> kClosest(vector<vector<int>>& points, int k) {",
    "    auto dist = [](vector<int>& p){ return p[0]*p[0] + p[1]*p[1]; };",
    "    priority_queue<pair<int,int>> maxH;",
    "    for (int i = 0; i < points.size(); i++) {",
    "        maxH.push({dist(points[i]), i});",
    "        if (maxH.size() > k) maxH.pop();",
    "    }",
    "    vector<vector<int>> res;",
    "    while (!maxH.empty()) { res.push_back(points[maxH.top().second]); maxH.pop(); }",
    "    return res;",
    "}"
  ]
},
{
  group: "Heap (Top K)",
  num: "#703",
  title: "Kth Largest Element in a Stream",
  difficulty: "Easy",
  description: "Design a class that finds the kth largest element in a stream. Implement add(val) which adds val to the stream and returns the kth largest.",
  example: `Input:  k=3, nums=[4,5,8,2], add(3)->4, add(5)->5, add(10)->5, add(9)->8, add(4)->8`,
  approach: "Maintain a min-heap of size k. When adding a new element, push and pop if size > k. Heap top is the kth largest.",
  complexity: "Time: O(log k) per add  |  Space: O(k)",
  code: [
    "class KthLargest {",
    "    priority_queue<int, vector<int>, greater<int>> minH;",
    "    int K;",
    "public:",
    "    KthLargest(int k, vector<int>& nums) : K(k) {",
    "        for (int n : nums) add(n);",
    "    }",
    "    int add(int val) {",
    "        minH.push(val);",
    "        if (minH.size() > K) minH.pop();",
    "        return minH.top();",
    "    }",
    "};"
  ]
},

// ══════════════════════ INTERVALS ══════════════════════
{
  group: "Intervals",
  num: "#56",
  title: "Merge Intervals",
  difficulty: "Medium",
  description: "Given an array of intervals, merge all overlapping intervals and return the result.",
  example: `Input:  intervals = [[1,3],[2,6],[8,10],[15,18]]\nOutput: [[1,6],[8,10],[15,18]]`,
  approach: "Sort by start time. Iterate and merge current interval with last result if they overlap.",
  complexity: "Time: O(n log n)  |  Space: O(n)",
  code: [
    "vector<vector<int>> merge(vector<vector<int>>& intervals) {",
    "    sort(intervals.begin(), intervals.end());",
    "    vector<vector<int>> res;",
    "    for (auto& iv : intervals) {",
    "        if (!res.empty() && iv[0] <= res.back()[1])",
    "            res.back()[1] = max(res.back()[1], iv[1]);",
    "        else",
    "            res.push_back(iv);",
    "    }",
    "    return res;",
    "}"
  ]
},
{
  group: "Intervals",
  num: "#435",
  title: "Non-overlapping Intervals",
  difficulty: "Medium",
  description: "Return the minimum number of intervals to remove to make the rest non-overlapping.",
  example: `Input:  intervals = [[1,2],[2,3],[3,4],[1,3]]\nOutput: 1`,
  approach: "Greedy: sort by end time. Keep track of the last non-overlapping interval's end. Count overlaps.",
  complexity: "Time: O(n log n)  |  Space: O(1)",
  code: [
    "int eraseOverlapIntervals(vector<vector<int>>& intervals) {",
    "    sort(intervals.begin(), intervals.end(),",
    "         [](auto& a, auto& b){ return a[1] < b[1]; });",
    "    int count = 0, end = INT_MIN;",
    "    for (auto& iv : intervals) {",
    "        if (iv[0] >= end) end = iv[1];",
    "        else count++;",
    "    }",
    "    return count;",
    "}"
  ]
},
{
  group: "Intervals",
  num: "#57",
  title: "Insert Interval",
  difficulty: "Medium",
  description: "Insert a new interval into a sorted list of non-overlapping intervals, merging if necessary.",
  example: `Input:  intervals = [[1,3],[6,9]], newInterval = [2,5]\nOutput: [[1,5],[6,9]]`,
  approach: "Add all intervals before new one, merge overlapping intervals, then add all remaining.",
  complexity: "Time: O(n)  |  Space: O(n)",
  code: [
    "vector<vector<int>> insert(vector<vector<int>>& intervals, vector<int>& newInterval) {",
    "    vector<vector<int>> res;",
    "    int i = 0, n = intervals.size();",
    "    while (i < n && intervals[i][1] < newInterval[0])",
    "        res.push_back(intervals[i++]);",
    "    while (i < n && intervals[i][0] <= newInterval[1]) {",
    "        newInterval[0] = min(newInterval[0], intervals[i][0]);",
    "        newInterval[1] = max(newInterval[1], intervals[i][1]);",
    "        i++;",
    "    }",
    "    res.push_back(newInterval);",
    "    while (i < n) res.push_back(intervals[i++]);",
    "    return res;",
    "}"
  ]
},
{
  group: "Intervals",
  num: "#252",
  title: "Meeting Rooms",
  difficulty: "Easy",
  description: "Given an array of meeting time intervals, determine if a person could attend all meetings.",
  example: `Input:  intervals = [[0,30],[5,10],[15,20]]\nOutput: false`,
  approach: "Sort by start time. If any meeting starts before the previous ends, return false.",
  complexity: "Time: O(n log n)  |  Space: O(1)",
  code: [
    "bool canAttendMeetings(vector<vector<int>>& intervals) {",
    "    sort(intervals.begin(), intervals.end());",
    "    for (int i = 1; i < intervals.size(); i++)",
    "        if (intervals[i][0] < intervals[i-1][1]) return false;",
    "    return true;",
    "}"
  ]
},

// ══════════════════════ BFS / DFS ══════════════════════
{
  group: "BFS/DFS",
  num: "#200",
  title: "Number of Islands",
  difficulty: "Medium",
  description: "Given a 2D grid of '1' (land) and '0' (water), count the number of islands.",
  example: `Input:  grid = [["1","1","0"],["1","1","0"],["0","0","1"]]\nOutput: 2`,
  approach: "DFS from each unvisited land cell, marking visited cells as '0'. Count DFS calls.",
  complexity: "Time: O(m*n)  |  Space: O(m*n) recursion stack",
  code: [
    "int numIslands(vector<vector<char>>& grid) {",
    "    int count = 0, m = grid.size(), n = grid[0].size();",
    "    function<void(int,int)> dfs = [&](int r, int c) {",
    "        if (r<0||r>=m||c<0||c>=n||grid[r][c]!='1') return;",
    "        grid[r][c] = '0';",
    "        dfs(r+1,c); dfs(r-1,c); dfs(r,c+1); dfs(r,c-1);",
    "    };",
    "    for (int r=0;r<m;r++) for (int c=0;c<n;c++)",
    "        if (grid[r][c]=='1') { dfs(r,c); count++; }",
    "    return count;",
    "}"
  ]
},
{
  group: "BFS/DFS",
  num: "#994",
  title: "Rotting Oranges",
  difficulty: "Medium",
  description: "Every minute, fresh oranges adjacent to rotten ones become rotten. Return the minimum minutes until no fresh oranges remain, or -1.",
  example: `Input:  grid = [[2,1,1],[1,1,0],[0,1,1]]\nOutput: 4`,
  approach: "Multi-source BFS from all initially rotten oranges simultaneously. Track time and count of remaining fresh oranges.",
  complexity: "Time: O(m*n)  |  Space: O(m*n)",
  code: [
    "int orangesRotting(vector<vector<int>>& grid) {",
    "    queue<pair<int,int>> q;",
    "    int fresh = 0, m = grid.size(), n = grid[0].size();",
    "    for (int r=0;r<m;r++) for (int c=0;c<n;c++) {",
    "        if (grid[r][c]==2) q.push({r,c});",
    "        else if (grid[r][c]==1) fresh++;",
    "    }",
    "    int time = 0;",
    "    int dirs[][2] = {{1,0},{-1,0},{0,1},{0,-1}};",
    "    while (!q.empty() && fresh > 0) {",
    "        int sz = q.size(); time++;",
    "        while (sz--) {",
    "            auto [r,c] = q.front(); q.pop();",
    "            for (auto& d : dirs) {",
    "                int nr=r+d[0], nc=c+d[1];",
    "                if (nr>=0&&nr<m&&nc>=0&&nc<n&&grid[nr][nc]==1) {",
    "                    grid[nr][nc]=2; fresh--; q.push({nr,nc});",
    "                }",
    "            }",
    "        }",
    "    }",
    "    return fresh ? -1 : time;",
    "}"
  ]
},
{
  group: "BFS/DFS",
  num: "#102",
  title: "Binary Tree Level Order Traversal",
  difficulty: "Medium",
  description: "Given the root of a binary tree, return the level order traversal of its nodes' values.",
  example: `Input:  root = [3,9,20,null,null,15,7]\nOutput: [[3],[9,20],[15,7]]`,
  approach: "BFS with a queue. Process all nodes at current level before moving to the next. Track level size.",
  complexity: "Time: O(n)  |  Space: O(n)",
  code: [
    "vector<vector<int>> levelOrder(TreeNode* root) {",
    "    vector<vector<int>> res;",
    "    if (!root) return res;",
    "    queue<TreeNode*> q;",
    "    q.push(root);",
    "    while (!q.empty()) {",
    "        int sz = q.size();",
    "        vector<int> level;",
    "        while (sz--) {",
    "            auto node = q.front(); q.pop();",
    "            level.push_back(node->val);",
    "            if (node->left) q.push(node->left);",
    "            if (node->right) q.push(node->right);",
    "        }",
    "        res.push_back(level);",
    "    }",
    "    return res;",
    "}"
  ]
},
{
  group: "BFS/DFS",
  num: "#133",
  title: "Clone Graph",
  difficulty: "Medium",
  description: "Given a reference to a node in an undirected graph, return a deep copy (clone) of the graph.",
  example: `Input:  adjList = [[2,4],[1,3],[2,4],[1,3]]\nOutput: Deep copy of the same graph`,
  approach: "BFS/DFS with a hash map from original nodes to cloned nodes. For each node, clone neighbors.",
  complexity: "Time: O(V+E)  |  Space: O(V)",
  code: [
    "Node* cloneGraph(Node* node) {",
    "    if (!node) return nullptr;",
    "    unordered_map<Node*, Node*> cloned;",
    "    queue<Node*> q;",
    "    q.push(node);",
    "    cloned[node] = new Node(node->val);",
    "    while (!q.empty()) {",
    "        auto curr = q.front(); q.pop();",
    "        for (auto neighbor : curr->neighbors) {",
    "            if (!cloned.count(neighbor)) {",
    "                cloned[neighbor] = new Node(neighbor->val);",
    "                q.push(neighbor);",
    "            }",
    "            cloned[curr]->neighbors.push_back(cloned[neighbor]);",
    "        }",
    "    }",
    "    return cloned[node];",
    "}"
  ]
},

// ══════════════════════ TREES ══════════════════════
{
  group: "Trees",
  num: "#104",
  title: "Maximum Depth of Binary Tree",
  difficulty: "Easy",
  description: "Given the root of a binary tree, return its maximum depth.",
  example: `Input:  root = [3,9,20,null,null,15,7]\nOutput: 3`,
  approach: "Recursive DFS: depth = 1 + max(left depth, right depth). Base case: null node returns 0.",
  complexity: "Time: O(n)  |  Space: O(h) where h = height",
  code: [
    "int maxDepth(TreeNode* root) {",
    "    if (!root) return 0;",
    "    return 1 + max(maxDepth(root->left), maxDepth(root->right));",
    "}"
  ]
},
{
  group: "Trees",
  num: "#236",
  title: "Lowest Common Ancestor of a Binary Tree",
  difficulty: "Medium",
  description: "Given a binary tree and two nodes p and q, find their lowest common ancestor (LCA).",
  example: `Input:  root = [3,5,1,6,2,0,8,null,null,7,4], p=5, q=1\nOutput: 3`,
  approach: "Post-order DFS. If current node is p or q, return it. LCA is where both left and right return non-null.",
  complexity: "Time: O(n)  |  Space: O(h)",
  code: [
    "TreeNode* lowestCommonAncestor(TreeNode* root, TreeNode* p, TreeNode* q) {",
    "    if (!root || root==p || root==q) return root;",
    "    auto left  = lowestCommonAncestor(root->left,  p, q);",
    "    auto right = lowestCommonAncestor(root->right, p, q);",
    "    if (left && right) return root;",
    "    return left ? left : right;",
    "}"
  ]
},
{
  group: "Trees",
  num: "#543",
  title: "Diameter of Binary Tree",
  difficulty: "Easy",
  description: "Given the root of a binary tree, return the length of the diameter (longest path between any two nodes).",
  example: `Input:  root = [1,2,3,4,5]\nOutput: 3  (path: 4→2→1→3)`,
  approach: "DFS returning height of each subtree. At each node, update diameter = leftHeight + rightHeight.",
  complexity: "Time: O(n)  |  Space: O(h)",
  code: [
    "int diameterOfBinaryTree(TreeNode* root) {",
    "    int diameter = 0;",
    "    function<int(TreeNode*)> height = [&](TreeNode* node) -> int {",
    "        if (!node) return 0;",
    "        int l = height(node->left), r = height(node->right);",
    "        diameter = max(diameter, l + r);",
    "        return 1 + max(l, r);",
    "    };",
    "    height(root);",
    "    return diameter;",
    "}"
  ]
},
{
  group: "Trees",
  num: "#124",
  title: "Binary Tree Maximum Path Sum",
  difficulty: "Hard",
  description: "Given the root of a binary tree, return the maximum path sum of any non-empty path.",
  example: `Input:  root = [-10,9,20,null,null,15,7]\nOutput: 42  (path: 15→20→7)`,
  approach: "DFS returning max gain from each subtree. At each node, update global max with left + node + right. Return node + max(left, right) to parent.",
  complexity: "Time: O(n)  |  Space: O(h)",
  code: [
    "int maxPathSum(TreeNode* root) {",
    "    int globalMax = INT_MIN;",
    "    function<int(TreeNode*)> dfs = [&](TreeNode* node) -> int {",
    "        if (!node) return 0;",
    "        int l = max(0, dfs(node->left));",
    "        int r = max(0, dfs(node->right));",
    "        globalMax = max(globalMax, l + r + node->val);",
    "        return node->val + max(l, r);",
    "    };",
    "    dfs(root);",
    "    return globalMax;",
    "}"
  ]
},

// ══════════════════════ DP BASICS ══════════════════════
{
  group: "DP Basics",
  num: "#70",
  title: "Climbing Stairs",
  difficulty: "Easy",
  description: "You can climb 1 or 2 steps at a time. How many distinct ways can you reach the top of n steps?",
  example: `Input:  n = 5\nOutput: 8`,
  approach: "dp[i] = dp[i-1] + dp[i-2]. Only need last two values — optimize to O(1) space.",
  complexity: "Time: O(n)  |  Space: O(1)",
  code: [
    "int climbStairs(int n) {",
    "    if (n <= 2) return n;",
    "    int a = 1, b = 2;",
    "    for (int i = 3; i <= n; i++) {",
    "        int c = a + b;",
    "        a = b; b = c;",
    "    }",
    "    return b;",
    "}"
  ]
},
{
  group: "DP Basics",
  num: "#198",
  title: "House Robber",
  difficulty: "Medium",
  description: "Houses in a line; adjacent houses have alarms. Return the max amount you can rob without robbing two adjacent houses.",
  example: `Input:  nums = [2,7,9,3,1]\nOutput: 12  (rob 2, 9, 1)`,
  approach: "dp[i] = max(dp[i-1], dp[i-2] + nums[i]). Use two rolling variables to avoid extra array.",
  complexity: "Time: O(n)  |  Space: O(1)",
  code: [
    "int rob(vector<int>& nums) {",
    "    int prev2 = 0, prev1 = 0;",
    "    for (int n : nums) {",
    "        int curr = max(prev1, prev2 + n);",
    "        prev2 = prev1;",
    "        prev1 = curr;",
    "    }",
    "    return prev1;",
    "}"
  ]
},
{
  group: "DP Basics",
  num: "#322",
  title: "Coin Change",
  difficulty: "Medium",
  description: "Given coin denominations and an amount, return the fewest coins needed to make up the amount, or -1 if impossible.",
  example: `Input:  coins = [1,5,11], amount = 15\nOutput: 3  (5+5+5 or 11+..., best = 3×5)`,
  approach: "Bottom-up DP. dp[i] = minimum coins to make amount i. For each coin, dp[i] = min(dp[i], dp[i-coin]+1).",
  complexity: "Time: O(amount * coins)  |  Space: O(amount)",
  code: [
    "int coinChange(vector<int>& coins, int amount) {",
    "    vector<int> dp(amount+1, amount+1);",
    "    dp[0] = 0;",
    "    for (int i = 1; i <= amount; i++)",
    "        for (int c : coins)",
    "            if (c <= i) dp[i] = min(dp[i], dp[i-c]+1);",
    "    return dp[amount] > amount ? -1 : dp[amount];",
    "}"
  ]
},
{
  group: "DP Basics",
  num: "#300",
  title: "Longest Increasing Subsequence",
  difficulty: "Medium",
  description: "Given an integer array nums, return the length of the longest strictly increasing subsequence.",
  example: `Input:  nums = [10,9,2,5,3,7,101,18]\nOutput: 4  (2,3,7,101)`,
  approach: "Patience sorting with binary search. Maintain a tails array where tails[i] is smallest tail for LIS of length i+1.",
  complexity: "Time: O(n log n)  |  Space: O(n)",
  code: [
    "int lengthOfLIS(vector<int>& nums) {",
    "    vector<int> tails;",
    "    for (int n : nums) {",
    "        auto it = lower_bound(tails.begin(), tails.end(), n);",
    "        if (it == tails.end()) tails.push_back(n);",
    "        else *it = n;",
    "    }",
    "    return tails.size();",
    "}"
  ]
}

]; // end problems

// ─── Build document ──────────────────────────────────────────────────────────

const children = [];

// Title page
children.push(
  new Paragraph({
    children: [new TextRun({ text: "LeetCode Patterns", bold: true, size: 56, font: SANS, color: "1F4E79" })],
    alignment: AlignmentType.CENTER, spacing: { before: 720, after: 240 }
  }),
  new Paragraph({
    children: [new TextRun({ text: "Optimized C++ Solutions", size: 32, font: SANS, color: "2E75B6" })],
    alignment: AlignmentType.CENTER, spacing: { before: 0, after: 240 }
  }),
  new Paragraph({
    children: [new TextRun({ text: "40 Problems • 10 Patterns", size: 26, font: SANS, color: "555555" })],
    alignment: AlignmentType.CENTER, spacing: { before: 0, after: 1440 }
  })
);

// Group problems
const groups = {};
for (const p of problems) {
  if (!groups[p.group]) groups[p.group] = [];
  groups[p.group].push(p);
}

const groupOrder = [
  "Sliding Window","Two Pointers","Binary Search",
  "Hashing + Prefix","Monotonic Stack","Heap (Top K)",
  "Intervals","BFS/DFS","Trees","DP Basics"
];

let first = true;
for (const grp of groupOrder) {
  const probs = groups[grp] || [];
  if (!first) children.push(pageBreak());
  first = false;

  children.push(h1(grp));
  children.push(sep());

  for (let i = 0; i < probs.length; i++) {
    const p = probs[i];
    if (i > 0) children.push(sep());

    children.push(h2(`${p.num} – ${p.title}`));
    children.push(
      new Paragraph({
        children: [
          new TextRun({ text: "Difficulty: ", bold: true, size: 22, font: SANS }),
          new TextRun({ text: p.difficulty, size: 22, font: SANS,
            color: p.difficulty==="Easy"?"2D6A2D":p.difficulty==="Medium"?"B36A00":"8B0000" })
        ],
        spacing: { before: 0, after: 80 }
      })
    );

    children.push(h3("Problem"));
    children.push(body(p.description));

    children.push(h3("Example"));
    children.push(...codeBlock(p.example.split("\n")));

    children.push(h3("Approach"));
    children.push(body(p.approach));

    children.push(h3("Complexity"));
    children.push(body(p.complexity));

    children.push(h3("C++ Solution"));
    children.push(...codeBlock(p.code));
  }
}

const doc = new Document({
  styles: {
    default: { document: { run: { font: SANS, size: 22 } } }
  },
  sections: [{
    properties: {
      page: {
        size: { width: 12240, height: 15840 },
        margin: { top: 1080, right: 1080, bottom: 1080, left: 1080 }
      }
    },
    children
  }]
});

Packer.toBuffer(doc).then(buf => {
  fs.writeFileSync(
    "40_IMP_LeetCode_Patterns_CPP.docx",
    buf
);
  console.log("Done!");
});