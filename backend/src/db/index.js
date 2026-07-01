import mongoose from "mongoose";
import dns from "node:dns";
import { DB_NAME } from "../utils/constants.js";

const getFallbackDnsServers = () => {
    const configuredServers = process.env.DNS_FALLBACK_SERVERS

    if (!configuredServers) {
        return ["8.8.8.8", "1.1.1.1"]
    }

    return configuredServers
        .split(",")
        .map((server) => server.trim())
        .filter(Boolean)
}

const connectDB = async () => {
    try {
        const connectionInstance = await mongoose.connect(process.env.MONGODB_URI, {
            dbName: DB_NAME
        })
        //*the connectionInstance will hold the response after connecting the database
        console.log(`\n MongoDB connected !! DB HOST: ${connectionInstance.connection.host}`)

    } catch (error) {
        if (error?.code === "ECONNREFUSED" && error?.syscall === "querySrv") {
            // Some local DNS proxies refuse SRV queries used by mongodb+srv URIs.
            dns.setServers(getFallbackDnsServers())

            try {
                const connectionInstance = await mongoose.connect(process.env.MONGODB_URI, {
                    dbName: DB_NAME
                })
                console.log(`\n MongoDB connected !! DB HOST: ${connectionInstance.connection.host}`)
                return
            } catch (retryError) {
                console.log("MONGODB connection retry failed", retryError)
                process.exit(1)
            }
        }

        console.log("MONGODB connection error", error);
        process.exit(1) //*their are many methods we will learn this in node js currently we will use the 1
    }
    
}


export default connectDB