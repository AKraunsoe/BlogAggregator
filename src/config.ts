import fs from 'fs';
import path from 'path';
import os from 'os';

type Config = {
    dbUrl: string;
    currentUserName: string;
}

export function setUser(userName: string): void {

    const config = readConfig();
    config.currentUserName = userName;

    const snakeCaseConfig = {
        db_url: config.dbUrl,
        current_user_name: config.currentUserName
    };

    const newConfig = JSON.stringify(snakeCaseConfig, null, 2);
    fs.writeFileSync(getConfigFilePath(), newConfig);
}

export function readConfig(): Config {
    const currentConfig = fs.readFileSync(getConfigFilePath(), 'utf-8');
    
    try {
        const configJson = JSON.parse(currentConfig);
        if(!configJson.db_url) {
                throw new Error('Missing required field "db_url" in configuration file.');
        }
        const config: Config = {
            dbUrl: configJson.db_url,
            currentUserName: configJson.current_user_name ? configJson.current_user_name : ''
        };
        return config;
    } catch (error) {
        throw new Error('Invalid configuration file format. Please ensure the .gatorconfig.json file is properly formatted.');   
    }

}

function getConfigFilePath(): string {
    return path.join(os.homedir(), '.gatorconfig.json');
}