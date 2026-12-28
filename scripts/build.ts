import { buildClient, cleanOutput, OUTPUT_DIR } from "./build-client.ts";

await cleanOutput();
await buildClient("production");
console.log(`Client built in ${OUTPUT_DIR}`);
