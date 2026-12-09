import dns from "node:dns";
import mongoose from "mongoose";

// Keep the process-wide setting (same as your other 20+ projects).
const DNS_SERVERS = ["8.8.8.8", "8.8.4.4"];
dns.setServers(DNS_SERVERS);

type MongooseCache = {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
};

declare global {
  // eslint-disable-next-line no-var
  var mongooseCache: MongooseCache | undefined;
}

const cached: MongooseCache =
  globalThis.mongooseCache ??
  (globalThis.mongooseCache = {
    conn: null,
    promise: null,
  });

/**
 * Returns a URI the MongoDB driver can connect to without doing any
 * SRV/TXT lookups of its own.
 *
 * - mongodb://...      -> returned unchanged.
 * - mongodb+srv://...  -> SRV + TXT are resolved here, through a dedicated
 *                         Resolver pinned to Google DNS (independent of any
 *                         global resolver state), and a standard
 *                         mongodb:// URI is built from the results.
 */
async function buildConnectionUri(uri: string): Promise<string> {
  if (!uri.startsWith("mongodb+srv://")) {
    return uri;
  }

  const url = new URL(uri.replace("mongodb+srv://", "https://"));

  const resolver = new dns.promises.Resolver();
  resolver.setServers(DNS_SERVERS);

  let srvRecords: dns.SrvRecord[];

  try {
    srvRecords = await resolver.resolveSrv(`_mongodb._tcp.${url.hostname}`);
  } catch (error) {
    console.error(
      "[MONGODB_DNS] SRV lookup failed.",
      "Dedicated resolver servers:",
      resolver.getServers(),
      "| Process default servers:",
      dns.getServers(),
    );
    throw error;
  }

  if (srvRecords.length === 0) {
    throw new Error(`No SRV records found for ${url.hostname}.`);
  }

  // TXT record carries authSource / replicaSet. Optional, so don't fail on it.
  let txtOptions = "";

  try {
    const txtRecords = await resolver.resolveTxt(url.hostname);
    txtOptions = txtRecords.map((chunks) => chunks.join("")).join("&");
  } catch (error) {
    console.warn("[MONGODB_DNS] TXT lookup failed, continuing without it:", error);
  }

  // SRV implies TLS. Precedence: tls default < TXT options < URI options.
  const params = new URLSearchParams();
  params.set("tls", "true");
  new URLSearchParams(txtOptions).forEach((value, key) => params.set(key, value));
  url.searchParams.forEach((value, key) => params.set(key, value));

  const hosts = srvRecords
    .slice()
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((record) => `${record.name}:${record.port}`)
    .join(",");

  // username/password stay percent-encoded exactly as in MONGO_URI.
  const auth = url.username
    ? `${url.username}${url.password ? `:${url.password}` : ""}@`
    : "";

  return `mongodb://${auth}${hosts}${url.pathname}?${params.toString()}`;
}

export async function connectToDatabase(): Promise<typeof mongoose> {
  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }

  const uri = process.env.MONGO_URI;

  if (!uri) {
    throw new Error("MONGO_URI is not configured.");
  }

  if (!cached.promise) {
    cached.promise = (async () => {
      const connectionUri = await buildConnectionUri(uri);

      return mongoose.connect(connectionUri, {
        bufferCommands: false,
        maxPoolSize: 10,
        minPoolSize: 0,
        serverSelectionTimeoutMS: 15000,
        socketTimeoutMS: 45000,
      });
    })()
      .then((instance) => {
        cached.conn = instance;
        console.log(`MongoDB connected: ${instance.connection.host}`);
        return instance;
      })
      .catch((error: unknown) => {
        cached.promise = null;
        cached.conn = null;

        console.error("MongoDB connection failed:", error);
        throw error;
      });
  }

  try {
    return await cached.promise;
  } finally {
    if (cached.conn) {
      cached.promise = null;
    }
  }
}