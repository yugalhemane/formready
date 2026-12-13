import { AudioLines, Braces, FileImage, FileText, ScanText, Video } from 'lucide-react';

export const toolCategories = [
  { id: 'pdf', label: 'PDF', icon: FileText, description: 'Compress PDFs, combine pages, and build PDFs from images.' },
  { id: 'image', label: 'Images', icon: FileImage, description: 'Prepare application photos and signatures to exact specifications.' },
  { id: 'audio', label: 'Audio', icon: AudioLines, description: 'Trim, split, combine, and export audio in your browser.' },
  { id: 'text', label: 'Text & productivity', icon: ScanText, description: 'Count, clean, compare, and transform text.' },
  { id: 'developer', label: 'Developer', icon: Braces, description: 'Format data and run useful developer utilities locally.' },
  { id: 'video', label: 'Video', icon: Video, description: 'Video tools will be added when they can run reliably in your browser.' },
];

// Only tools with a working route and implementation are listed here.
export const tools = [
  { id: 'pdf-workbench', category: 'pdf', title: 'PDF workbench', description: 'Compress, merge PDFs, or turn images into a PDF.', path: '/tool/pdf', kind: 'existing', featured: true },
  { id: 'application-image', category: 'image', title: 'Photo & signature resizer', description: 'Crop, resize, and check image dimensions and KB.', path: '/tool/custom', kind: 'existing', featured: true },
  { id: 'audio-editor', category: 'audio', title: 'Audio editor', description: 'Preview a waveform, trim or split clips, combine tracks, and export WAV.', path: '/tools/audio-editor', kind: 'audio', featured: true },
  { id: 'word-counter', category: 'text', title: 'Word counter', description: 'Count words, characters, paragraphs, and lines.', path: '/tools/word-counter', kind: 'text', featured: false },
  { id: 'case-converter', category: 'text', title: 'Case converter', description: 'Convert text to upper, lower, title, or sentence case.', path: '/tools/case-converter', kind: 'text', featured: false },
  { id: 'duplicate-lines', category: 'text', title: 'Duplicate line remover', description: 'Remove repeated lines while keeping their original order.', path: '/tools/duplicate-lines', kind: 'text', featured: false },
  { id: 'text-compare', category: 'text', title: 'Text compare', description: 'Find lines that differ between two text passages.', path: '/tools/text-compare', kind: 'text', featured: false },
  { id: 'url-encoder', category: 'text', title: 'URL encoder & decoder', description: 'Encode or decode URL components on this device.', path: '/tools/url-encoder', kind: 'text', featured: false },
  { id: 'json-formatter', category: 'developer', title: 'JSON formatter', description: 'Validate and format JSON with readable error feedback.', path: '/tools/json-formatter', kind: 'developer', featured: false },
  { id: 'base64', category: 'developer', title: 'Base64 encoder & decoder', description: 'Encode or decode UTF-8 text locally.', path: '/tools/base64', kind: 'developer', featured: false },
  { id: 'uuid-generator', category: 'developer', title: 'UUID generator', description: 'Create random UUIDs with your browser’s crypto API.', path: '/tools/uuid-generator', kind: 'developer', featured: false },
  { id: 'timestamp', category: 'developer', title: 'Timestamp converter', description: 'Convert dates to Unix time and Unix time back to dates.', path: '/tools/timestamp', kind: 'developer', featured: false },
  { id: 'regex-tester', category: 'developer', title: 'Regex tester', description: 'Try a JavaScript regular expression against sample text.', path: '/tools/regex-tester', kind: 'developer', featured: false },
  { id: 'hash-generator', category: 'developer', title: 'SHA-256 hash', description: 'Create a SHA-256 digest locally using Web Crypto.', path: '/tools/hash-generator', kind: 'developer', featured: false },
];

export const toolById = Object.fromEntries(tools.map((tool) => [tool.id, tool]));
