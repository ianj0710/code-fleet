# Code Fleet Multiplayer

Code Fleet pairs pupils randomly in private 1v1 matches. The teacher chooses OCR J277 topics, opens a room and shares its code or join link. Pupils enter a nickname and the code. There are no pupil accounts. The room supports up to 40 pupils. If the number is odd, one pupil plays a computer opponent that selects random unplayed squares.

## Try it locally

1. Extract the ZIP and open a terminal in the folder containing `wrangler.jsonc`.
2. With Node.js installed, run `npx wrangler dev`.
3. Open the local URL printed in the terminal and create a room.
4. Open the pupil join link in two separate browser profiles or private windows with separate sessions. Add two nicknames, then start matches from the teacher view.
5. Auto-place both fleets to get straight to the first question. Answer correctly, choose a square and check the result appears for both players. Refresh a pupil tab and check it returns to the same match.

## Deploy to SJCLearn

1. From the same folder run `npx wrangler login` and then `npx wrangler deploy`.
2. Run the two-browser test on the Worker URL printed by Wrangler.
3. In Cloudflare, open **Workers & Pages**, select **code-fleet**, then open **Settings → Domains & Routes → Add → Custom Domain**. Enter an unused hostname such as `codefleet.sjclearn.com`.
4. Add a Code Fleet tile or link to the SJCLearn homepage if you want pupils to find it there.

Deploy the whole project as a Worker. Its configuration includes the frontend and the SQLite-backed Durable Object that stores rooms. Uploading only the static HTML and JavaScript will leave the multiplayer API unavailable. The **Offline team game** link opens the original teacher-led version.

## Running a lesson

- Pick the topics before creating a room. The same selection applies to all matches in that room.
- Share only the room code or pupil link. Ask pupils to use classroom nicknames.
- Start random matches once everyone has joined. The teacher view shows pairings and winners.
- Keep the teacher tab open. Refreshing the same tab keeps the session. If a pupil closes the tab, their browser may lose the session. Use a fresh room if a player cannot recover their session.
- Close the room when the lesson is finished. Rooms expire eight hours after creation. Closing a room clears nicknames and match state immediately.

## Cloudflare references

- [Deploy a Worker](https://developers.cloudflare.com/workers/get-started/guide/)
- [Add a Worker custom domain](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/)
