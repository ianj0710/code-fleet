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

## Timed matches

All pupils get 60 seconds to place their fleets once the teacher starts matches. At zero, ships already saved stay in place and the game fills the remaining spaces. Each question has its own 60-second timer. A correct answer starts a separate 60-second timer to fire. Letting either timer expire passes the turn.

For an existing GitHub-connected deployment, upload the updated `worker.js`, `public/game.js` and `public/style.css` to the same paths in your repository and commit to the deployment branch. Cloudflare will build the update. Use a new room to try the timers.

## Tournaments

Choose **Tournament** when creating a room. Start with at least two pupils. Winners advance in the championship. Players eliminated from the championship continue in consolation matches. Consolation winners are paired together where numbers allow. The teacher advances the whole room after the pupil-versus-pupil matches finish. The final round includes the championship final and consolation matches.

A win earns 5 × the round number. A completed loss earns 3 points. The league table ranks total points and pupils with equal points share a rank. The championship winner is shown separately. If a group has an odd number, the unpaired pupil plays the computer for practice and earns no league points. An unpaired championship pupil advances automatically. Practice games do not block the next round.

The bank contains 336 original multiple-choice questions, including calculation and code-trace variants. A pupil’s earlier tournament questions are deprioritised while unseen questions are available for the selected topics.

For this release, update `worker.js`, `questions.js`, `public/game.js`, `public/style.css` and `public/offline.html` in GitHub. Use a new room to start a tournament.


## Course selection

Choose OCR GCSE Computer Science, Eduqas GCSE Business or Pearson Edexcel GCSE Business on the home screen before creating a room. Then select topics and the game mode. Edexcel has Theme 1 and Theme 2 shortcuts, and Eduqas is organised by its six subject areas. The room code determines the course for every pupil who joins.

The Business courses use 40 original starter questions mapped to the two specifications. The offline game still uses OCR Computer Science.

Deploy the full updated package together, including `business-questions.js` and the updated `public/topics.js`.
