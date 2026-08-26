# Architecture

```
React / Vite → Axios API client → Express routes → auth/validation middleware
                                                  → controllers/services boundary
                                                  → Mongoose models → MongoDB Atlas
```

The client owns only view state, a browser-persisted cart and wishlist. Sensitive state lives on the API. Tokens encode a user identifier, while every protected route loads the user from the database and checks the server-side role.

During checkout the API reads products again, verifies stock, snapshots item prices, updates inventory and creates the order inside a transaction. Historic orders therefore remain correct if product pricing changes later.

For production host the React application on Vercel/Netlify, API on Render/Railway and database on MongoDB Atlas. Set the API's `CLIENT_URL` to the frontend origin for restrictive CORS.
