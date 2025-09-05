type LogType = "info" | "success" | "warn" | "error";

export const logger = (message: string, type: LogType = "info"): void => {
  switch (type) {
    case "success":
      console.log("\x1b[32m%s\x1b[0m", message); // Green
      break;
    case "warn":
      console.log("\x1b[33m%s\x1b[0m", message); // Yellow
      break;
    case "error":
      console.log("\x1b[31m%s\x1b[0m", message); // Red
      break;
    case "info":
    default:
      console.log("\x1b[34m%s\x1b[0m", message); // Blue
      break;
  }
};
