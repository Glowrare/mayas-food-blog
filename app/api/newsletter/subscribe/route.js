import { createSubscribeHandler } from 'lib/newsletter/subscribe.mjs';

export const runtime = 'nodejs';

const subscribe = createSubscribeHandler();
export async function POST(request) {
  return subscribe(request);
}
