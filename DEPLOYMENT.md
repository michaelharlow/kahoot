# Quick Deployment Guide for Render

## Prerequisites
- [ ] Code pushed to GitHub repository
- [ ] GitHub account
- [ ] Render account (free at https://render.com)

## Deployment Steps

### 1. Push to GitHub
```bash
git add .
git commit -m "Ready for deployment"
git push origin main
```

### 2. Deploy to Render

#### Option A: Blueprint Deployment (Easiest - Recommended)
1. Go to https://dashboard.render.com
2. Click **"New +"** → **"Blueprint"**
3. Connect your GitHub repository
4. Click **"Apply"**
5. Wait for deployment to complete (~5-10 minutes)
6. Click on your service to get the URL

#### Option B: Manual Deployment
1. Go to https://dashboard.render.com
2. Click **"New +"** → **"Web Service"**
3. Connect your GitHub repository
4. Configure:
   - **Name**: `kahoot-quiz-app` (or any name you prefer)
   - **Region**: Choose closest to you
   - **Branch**: `main`
   - **Root Directory**: Leave empty
   - **Environment**: `Python 3`
   - **Build Command**: 
     ```
     cd backend && pip install -r requirements.txt && cd ../frontend && npm install && npm run build
     ```
   - **Start Command**: 
     ```
     cd backend && python main.py
     ```
   - **Instance Type**: `Free`
5. Click **"Create Web Service"**
6. Wait for deployment (~5-10 minutes)

### 3. Access Your App
Once deployed, you'll get a URL like:
```
https://kahoot-quiz-app.onrender.com
```

### 4. Test Your Deployment
1. Open the URL in your browser
2. Click "Host a Quiz"
3. Create a test quiz
4. Open the app on your phone
5. Join using the code
6. Test the voting functionality

## Important Notes

### First Request Delay (Free Tier)
- Render's free tier spins down after 15 minutes of inactivity
- First request after inactivity may take 30-60 seconds to wake up
- Subsequent requests will be fast

### WebSocket Connections
- WebSockets work automatically with HTTPS
- No additional configuration needed
- The app automatically uses `wss://` in production

### Debugging
If deployment fails, check the logs:
1. Go to your service in Render dashboard
2. Click on "Logs" tab
3. Look for errors in the build or runtime logs

Common issues:
- **Build fails**: Check that both `backend/` and `frontend/` folders exist
- **Frontend build error**: Check `package.json` and dependencies
- **Python errors**: Verify `requirements.txt` is correct
- **Port errors**: The app uses Render's `$PORT` environment variable automatically

### Updating Your App
After making changes:
```bash
git add .
git commit -m "Your changes"
git push origin main
```
Render will automatically rebuild and redeploy!

## Cost
- **Free tier**: Perfect for this app!
- Limitations: 
  - 750 hours/month (plenty for a single service)
  - Sleeps after 15 min inactivity
  - Slower cold starts

## Next Steps After Deployment
- Share your quiz app URL with friends!
- Test with multiple participants
- Create fun quizzes for events, classrooms, or parties
- Consider upgrading to paid tier if you need:
  - No sleep/instant responses
  - Custom domain
  - More resources

---

That's it! Your Kahoot-like quiz app should now be live! 🎉
