import type { NextApiRequest, NextApiResponse } from "next";
import { createApp } from "../../../../../backend/src/app";
import { ensureDbConnected } from "../../../../../backend/src/config/db";

export const config = {
  api: {
    bodyParser: false,
    externalResolver: true,
  },
  maxDuration: 60,
};

const app = createApp();

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  await ensureDbConnected();
  return app(req, res);
}
