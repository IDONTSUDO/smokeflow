import fetch from 'node-fetch';
import { Result } from '../helpers/result';


export class HttpRepository {
    serverUrl: string;
    constructor(serverUrl: string) {
        this.serverUrl = serverUrl
    }
    query = async <T>(url: string, data?: any): Promise<Result<any, T>> => {
        try {
            const response = await fetch(`${this.serverUrl}/${url}`.replaceAll('//', '/'), {
                method: 'POST', body: JSON.stringify(data), headers: {
                    "content-type": 'application/json; charset=utf-8'
                }
            });
            // console.log(response.body);
            if (!response.ok) {
                console.log(await response.json())
                return Result.error(`HTTP error! status: ${response.status}`);
            }
            return Result.ok((await response.json()) as T)
        } catch (error) {
            return Result.error(error);
        }
    }
}