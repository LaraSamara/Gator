import fs from "fs"
import os from "os"
import path from "path"

export type Config = {
  dbUrl: string
  currentUserName?: string
}

function getConfigFilePath(): string {
  return path.join(os.homedir(), ".gatorconfig.json")
}

function validateConfig(rawConfig: Config): Config {
  return {
    dbUrl: rawConfig.db_url,
    currentUserName: rawConfig.current_user_name,
  }
}

export function readConfig(): Config {
  const filePath = getConfigFilePath()

  const fileContent = fs.readFileSync(filePath, "utf-8")
  const parsed = JSON.parse(fileContent)

  return validateConfig(parsed)
}

function writeConfig(cfg: Config): void {
  const filePath = getConfigFilePath()

  const json = {
    db_url: cfg.dbUrl,
    current_user_name: cfg.currentUserName,
  }

  fs.writeFileSync(filePath, JSON.stringify(json, null, 2))
}

export function setUser(userName: string): void {
  const config = readConfig()
  config.currentUserName = userName
  writeConfig(config)
}
