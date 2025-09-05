import { IConfig } from "../shared/types.js";

/**
 * @description: Used to get arguments for FFMPEG child process based on your jobSetting or similar file
 * @param output: properties of output from yout jobSettings
 * @param config: {inputFile, outputPlaylistFile, segmentFilePattern}
 * @returns string[]
 */
export const getVideoArgs = (output: any, config: IConfig): string[] => {
  const { inputFile, outputPlaylistFile, segmentFilePattern } = config;
  const { VideoDescription, AudioDescriptions, NameModifier } = output;

  // Video
  const height = VideoDescription.Height;
  const width = VideoDescription.Width;
  const fps = VideoDescription.CodecSettings.H264Settings.FramerateNumerator;
  const maxBitrate = VideoDescription.CodecSettings.H264Settings.MaxBitrate;
  const gopSizeInSeconds =
    VideoDescription.CodecSettings.H264Settings.GopSizeInSeconds;
  const minInterval = VideoDescription.CodecSettings.H264Settings.MinInterval;
  const sceneCutThreshold =
    VideoDescription.CodecSettings.H264Settings.SceneCutThreshold;

  // Audio
  const audioBitrate = AudioDescriptions[0].CodecSettings.AacSettings.Bitrate;
  const audioSampleRate =
    AudioDescriptions[0].CodecSettings.AacSettings.SampleRate;

  return [
    "-y",
    "-i",
    inputFile,
    "-vf",
    `scale=${width}:${height}`,
    "-c:v",
    "libx264",
    "-b:v",
    `${maxBitrate}`,
    "-r",
    `${fps}`,
    "-c:a",
    "aac",
    "-b:a",
    `${audioBitrate}`,
    "-ar",
    `${audioSampleRate}`,
    "-f",
    "hls",
    "-hls_time",
    "5",
    "-hls_list_size",
    "0",
    "-g",
    `${gopSizeInSeconds * fps}`,
    "-keyint_min",
    `${minInterval}`,
    "-sc_threshold",
    `${sceneCutThreshold}`,
    "-start_number",
    "1",
    "-hls_segment_filename",
    segmentFilePattern,
    outputPlaylistFile,
  ];
};
