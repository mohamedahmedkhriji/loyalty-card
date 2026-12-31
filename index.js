// Start of the site on Vercel. Everywhere else it starts with src/server.js.
import { Hono } from 'hono';
import { handle } from './src/cloud.js';

const site = new Hono();
site.all('*', c => handle(c.req.raw, c.env));
export default site;
