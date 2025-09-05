import { spawn } from "child_process";
import fs from "fs";
import path, { dirname } from "path";
import { fileURLToPath } from "url";

const runFFmpeg = async (args: string[]) =>
  new Promise<void>((resolve, reject) => {
    const ffmpeg = spawn("ffmpeg", args);
    console.info("[CHILD PROCESS COMMAND] fmpeg", args.join(" "));
    ffmpeg.stderr.on("data", (d) => process.stderr.write(d));
    ffmpeg.on("close", (code) =>
      code === 0
        ? resolve()
        : reject(new Error(`FFmpeg exited with code ${code}`))
    );
  });

export const EncodeVideo = async (
  inputFile: string,
  outDir: string,
  jobSettingsFile = "jobSettings.json"
) => {
  const __dirname = dirname(fileURLToPath(import.meta.url));
  console.info(`Current Directory: ${__dirname}`);

  try {
    const jobSettings = JSON.parse(
      fs.readFileSync(`${__dirname}/${jobSettingsFile}`, "utf-8")
    );
    const outputDir = `${__dirname}/${outDir}/${inputFile.split(".")[0]}`;
    fs.mkdirSync(outputDir, { recursive: true });

    const outputs = jobSettings.Settings.OutputGroups[0].Outputs;

    // const masterPlaylistLines: string[] = ["#EXTM3U"];

    for (const output of outputs) {
      const { VideoDescription, AudioDescriptions, NameModifier } = output;
      const width = VideoDescription.Width;
      const height = VideoDescription.Height;

      const fps =
        VideoDescription.CodecSettings.H264Settings.FramerateNumerator;
      const maxBitrate = VideoDescription.CodecSettings.H264Settings.MaxBitrate;
      const gopSizeInSeconds =
        VideoDescription.CodecSettings.H264Settings.GopSizeInSeconds;
      const minInterval =
        VideoDescription.CodecSettings.H264Settings.MinInterval;
      const sceneCutThreshold =
        VideoDescription.CodecSettings.H264Settings.SceneCutThreshold;

      const audioBitrate =
        AudioDescriptions[0].CodecSettings.AacSettings.Bitrate;
      const audioSampleRate =
        AudioDescriptions[0].CodecSettings.AacSettings.SampleRate;

      const variantName = NameModifier.replace("_", "");
      const variantDir = path.join(outputDir, variantName);
      fs.mkdirSync(variantDir, { recursive: true });

      const playlistFile = path.join(variantDir, "index.m3u8");

      const args = [
        "-y", // overwrite existing file without asking
        "-i", // input file
        `${__dirname}/inputs/${inputFile}`,
        "-vf", // video filter
        `scale=${width}:${height}`,
        "-c:v", // video codec
        "libx264", // H.264 encoder
        "-b:v", // target video bitrate
        `${maxBitrate}`,
        "-r", // frame rate
        `${fps}`,
        "-c:a", // audio codec
        "aac",
        "-b:a", // audio bitrate
        `${audioBitrate}`,
        "-ar", // audio sample rate
        `${audioSampleRate}`,
        "-f", // output format
        "hls",
        "-hls_time", // segment time
        "5",
        "-hls_list_size", // number of entries in playlist
        "0", // no limit
        "-g", // [Group of Pictures (GOP) Size] distance between two keyframes
        `${gopSizeInSeconds * fps}`, // because ffmgeg only supprts gop size in frames so miltiply by fps to get gop size in seconds
        "-keyint_min", // min interval between two keyframes
        `${minInterval}`,
        "-sc_threshold", // tells the encoder when to insert a keyframe at a scene change
        `${sceneCutThreshold}`, // 0 => disables scene-cut detection → keyframes only appear at GOP intervals
        "-start_number",
        "1",
        "-hls_segment_filename", // hls segment file pattern
        `${path.join(
          variantDir,
          `${inputFile.split(".")[0]}${NameModifier}_%05d.ts`
        )}`, // %d => integer placeholder, 05 => 5 digits ==> segment_00001.ts, segment_002.ts.....etc.
        playlistFile, // output hls playlist .m3u8 file
      ];

      console.log(`Encoding ${variantName} => ${playlistFile}`);
      await runFFmpeg(args);

      // masterPlaylistLines.push(
      //   `#EXT-X-STREAM-INF:BANDWIDTH=${maxBitrate},RESOLUTION=${width}x${height}`,
      //   `${variantName}/index.m3u8`
      // );
    }

    // const masterPlaylistPath = path.join(outputDir, "master.m3u8");
    // fs.writeFileSync(masterPlaylistPath, masterPlaylistLines.join("\n"));
    // console.log(`Master playlist generated => ${masterPlaylistPath}`);
  } catch (error: any) {
    console.error(`[ERROR] ${error}`);
  }
};
