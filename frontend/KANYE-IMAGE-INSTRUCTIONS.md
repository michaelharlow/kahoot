# Kanye West Face Image

To enable the Kanye confetti effect, you need to add an image file:

1. Find a Kanye West face image (PNG format recommended)
2. Save it as `ye-face.png`
3. Place it in the `frontend/public/` directory

The image will be used for the confetti effect when participants vote "Yes" on any question.

## Where to find the image
You can use any image of Kanye West's face. Recommended:
- Square format (1:1 ratio)
- Transparent background (PNG)
- File size: < 500KB for better performance

## Directory structure
```
frontend/
  ├── public/
  │   ├── ye-face.png  ← Place image here
  │   └── vite.svg
  ├── src/
  └── package.json
```

If you don't have the image yet, you can:
1. Use a placeholder image temporarily
2. Or use any other image (just rename it to `ye-face.png`)
3. The confetti will still work, just with a different image

## For deployment
Make sure the image is committed to your repository so it's included when deploying to Render.
