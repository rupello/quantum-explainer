<a href="https://rupello.github.io/quantum-explainer/" target="_blank" rel="noopener noreferrer"><strong>▶ Open the interactive page in a new tab</strong></a>

# Quantum Mechanics, Simply Explained

A single-page explainer covering Schrödinger vs Heisenberg, the Copenhagen interpretation, spin, superposition and measurement, and how these lead to quantum computers. It includes two interactive demos:

- **Stern–Gerlach detector screen**: set the atoms' spin direction and the magnet angle, fire atoms, and compare the counts with the predicted odds, cos²(θ/2).
- **Three-magnet sequence**: shows how a sideways measurement erases an earlier up/down answer.

Plain HTML, CSS and JavaScript with no build step and no dependencies.

## Publish with GitHub Pages

1. In the repo, go to **Settings → Pages**.
2. Under **Build and deployment**, choose **Deploy from a branch**, select `main` and `/ (root)`, then click **Save**.
3. After a minute or so the site will be live at `https://rupello.github.io/quantum-explainer/`.

## Run locally

```sh
python3 -m http.server 8000
# then open http://localhost:8000
```
