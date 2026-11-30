import Store, { Options } from "electron-store";
import { app } from "electron";
import fs from "fs";
import path from "path";
import log from "electron-log";

export function openStore<T extends Record<string, unknown>>(options: Options<T> = {}): Store<T> {
    try {
        return new Store<T>(options);
    } catch (error) {
        if (!(error instanceof SyntaxError)) throw error;

        const name = options.name ?? "config";
        const file = path.join(options.cwd ?? app.getPath("userData"), `${name}.json`);
        const backup = path.join(path.dirname(file), `${name}.broken-${new Date().toISOString().replace(/[:.]/g, "-")}.json`);
        fs.renameSync(file, backup);
        log.warn(`${file} is not valid JSON, kept it as ${backup} and started with defaults`);
        return new Store<T>(options);
    }
}
