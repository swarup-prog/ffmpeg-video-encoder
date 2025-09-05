// Example FFmpeg arguments used with Node.js child_process

const args = [
"-y", // Overwrite output file if it already exists

"-i", // Input file
`${__dirname}/inputs/${inputFile}`,

"-vf", // Video filter
`scale=${width}:${height}`, // Resize video to target width × height

"-c:v", // Video codec
"libx264", // H.264 encoder

"-b:v", // Target video bitrate
`${maxBitrate}`,

"-r", // Frame rate (FPS)
`${fps}`,

"-c:a", // Audio codec
"aac",

"-b:a", // Audio bitrate
`${audioBitrate}`,

"-ar", // Audio sample rate
`${audioSampleRate}`,

"-f", // Output format
"hls", // Generate HLS (HTTP Live Streaming) output

"-hls_time", // Segment duration (in seconds)
"5",

"-hls_list_size", // Max entries in playlist
"0", // 0 = unlimited (all segments included)

"-g", // GOP (Group of Pictures) size → distance between keyframes
`${gopSizeInSeconds * fps}`, // Convert GOP seconds to frames (FFmpeg requires frames)

"-keyint_min", // Minimum interval between two keyframes
`${minInterval}`,

"-sc_threshold", // Scene-cut threshold
`${sceneCutThreshold}`, // 0 = disable scene-based keyframes (strict GOP only)

"-start_number", // Starting index for HLS segment files
"1",

"-hls*segment_filename", // HLS segment file naming pattern
`${path.join(variantDir, `${inputFileName}${NameModifier}*%05d.ts`)}`,
// %05d → zero-padded 5-digit numbering (e.g., 00001.ts, 00002.ts, ...)

playlistFile, // Output HLS playlist (.m3u8 file)
];
