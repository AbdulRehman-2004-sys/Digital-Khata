import fs from 'fs';
import path from 'path';
import { app } from 'electron';

export class LoggerService {
  private logFilePath: string = '';

  constructor() {
    try {
      const logsDir = app
        ? path.join(app.getPath('userData'), 'KhataData', 'logs')
        : path.join(process.cwd(), 'userData', 'KhataData', 'logs');

      if (!fs.existsSync(logsDir)) {
        fs.mkdirSync(logsDir, { recursive: true });
      }

      this.logFilePath = path.join(logsDir, 'app.log');
    } catch (e) {
      console.error('Failed to initialize LoggerService directory:', e);
    }
  }

  private write(level: 'INFO' | 'WARN' | 'ERROR', message: string, context?: any): void {
    const timestamp = new Date().toISOString();
    let logLine = `[${timestamp}] [${level}] ${message}`;

    if (context) {
      try {
        logLine += ` | Context: ${JSON.stringify(context)}`;
      } catch (_) {
        logLine += ` | Context: [Unserializable]`;
      }
    }

    logLine += '\n';

    // Print to stdout
    if (level === 'ERROR') {
      console.error(logLine.trim());
    } else {
      console.log(logLine.trim());
    }

    // Append to file
    if (this.logFilePath) {
      try {
        fs.appendFileSync(this.logFilePath, logLine);
      } catch (err) {
        console.error('Failed to write log to app.log:', err);
      }
    }
  }

  public info(message: string, context?: any): void {
    this.write('INFO', message, context);
  }

  public warn(message: string, context?: any): void {
    this.write('WARN', message, context);
  }

  public error(message: string, context?: any): void {
    this.write('ERROR', message, context);
  }

  public getLogFilePath(): string {
    return this.logFilePath;
  }
}

export const logger = new LoggerService();
