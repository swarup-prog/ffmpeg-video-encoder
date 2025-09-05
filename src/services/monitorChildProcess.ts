import { spawn, exec } from "child_process";

export const monitorChildProcess = (
  child: ReturnType<typeof spawn>,
  interval = 2000
) => {
  const start = Date.now();

  const timer = setInterval(() => {
    const elapsed = ((Date.now() - start) / 1000).toFixed(1);

    exec(`ps -o pid,%cpu,%mem,rss,etime -p ${child.pid}`, (err, stdout) => {
      if (!err) {
        console.log(`\n[Time: ${elapsed}s]`);
        console.log(stdout.trim());
      }
    });
  }, interval);

  child.on("close", (code) => {
    clearInterval(timer);
    const totalTime = ((Date.now() - start) / 1000).toFixed(1);
    console.log(
      `\nChild process exited with code ${code}. Total time: ${totalTime}s`
    );
  });
};
