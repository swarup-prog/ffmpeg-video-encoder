import { spawn } from "child_process";
import fs from "fs";
import path, { dirname } from "path";
import { fileURLToPath } from "url";
import { getVideoArgs } from "./services/getVideoArgs.js";
import { IConfig } from "./shared/types.js";
import { logger } from "./utils/logger.js";

const runFFmpeg = async (args: string[]) =>
  new Promise<void>((resolve, reject) => {
    const ffmpeg = spawn("ffmpeg", args);
    logger("[CHILD PROCESS COMMAND] fmpeg " + args.join(" "), "warn");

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
  logger(`Current Directory: ${__dirname}`);

  const processStartTime = Date.now();
  const cpuStart = process.cpuUsage();
  let peakMemory = process.memoryUsage().rss; // start with current memory

  const memInterval = setInterval(() => {
    const currentMem = process.memoryUsage().rss;
    if (currentMem > peakMemory) {
      peakMemory = currentMem; // update peak
    }
  }, 500);

  try {
    const jobSettings = JSON.parse(
      fs.readFileSync(`${__dirname}/${jobSettingsFile}`, "utf-8")
    );
    const inputFileName = inputFile.split(".")[0];
    const outputDir = `${__dirname}/${outDir}/${inputFileName}`;
    fs.mkdirSync(outputDir, { recursive: true });

    const outputs = jobSettings.Settings.OutputGroups[0].Outputs;

    for (const output of outputs) {
      const { NameModifier } = output;

      const variantName = NameModifier.replace("_", "");
      const variantDir = path.join(outputDir, variantName);
      fs.mkdirSync(variantDir, { recursive: true });

      const variantFileName = `${inputFileName}${NameModifier}`;
      const playlistFile = path.join(variantDir, `${variantFileName}.m3u8`);

      const config: IConfig = {
        inputFile: `${__dirname}/inputs/${inputFile}`,
        segmentFilePattern: `${path.join(
          variantDir,
          `${variantFileName}_%05d.ts`
        )}`,
        outputPlaylistFile: playlistFile,
      };

      const args = getVideoArgs(output, config);

      logger(`Encoding ${variantName} => ${playlistFile}`, "warn");
      await runFFmpeg(args);
    }

    // Performace metrics
    clearInterval(memInterval);
    const processEndTime = Date.now();
    const cpuEnd = process.cpuUsage(cpuStart);

    const performanceData = {
      processId: `${Date.now()}-${Math.floor(Math.random() * 10000)}`,
      fileName: inputFile,
      processStartTime: new Date(processStartTime).toISOString(),
      processEndTime: new Date(processEndTime).toISOString(),
      TotalTimeTaken: `${((processEndTime - processStartTime) / 1000).toFixed(
        2
      )}s`,
      peakMemoryUsed: `${(peakMemory / 1024 / 1024).toFixed(2)} MB`,
      totalCpuUsed: `${((cpuEnd.user + cpuEnd.system) / 1000).toFixed(2)} ms`,
    };

    const perfFile = path.join(__dirname, "performance.json");
    let perfData: any[] = [];

    if (fs.existsSync(perfFile)) {
      const existing = fs.readFileSync(perfFile, "utf-8");
      perfData = existing ? JSON.parse(existing) : [];
    }

    perfData.push(performanceData);
    fs.writeFileSync(perfFile, JSON.stringify(perfData, null, 2));

    logger(`Performance data saved to performance.json`, "info");
  } catch (error: any) {
    logger(`[ERROR] ${error}`, "error");
  }
};
