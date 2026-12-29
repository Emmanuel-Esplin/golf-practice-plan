# 12-week golf practice plan

An interactive plan that takes a beginner from first grip to first round of golf.

**Open it: https://emmanuel-esplin.github.io/golf-practice-plan/**

![The scorecard at the top of the page, with one column per week](docs/screenshot.png)

*The scores in the screenshot are invented.*

![The tempo trainer, swing clock, circle drill and home timer](docs/tools.png)

## What it does

- Lays the 12 weeks out as a scorecard, with your tasks and test scores in each column
- Scores three weekly tests ball by ball: putts from 1 m, chips within 3 m and solid strikes
- Keeps time for your swing with a 3D golfer and a "one-and-two" count
- Shows how far back to swing for 7:30, 9:00 and 10:30, and remembers your distances
- Runs the circle drill on a 3D green, and times a 10-minute home session
- Lets you turn each 3D picture, with front, down-the-line and overhead views of the golfer
- Records 9 or 18 holes, and hides the total until you finish
- Charts your tests and practice time
- Includes ten rules from Harry Vardon's *The Complete Golfer* (1905), each with a way to practise it

Your log is stored only in your browser. Use **Download a backup** to move it to another device. You can also export it as CSV.

## Run it locally

There is nothing to install or build.

```sh
npm start   # serves http://localhost:8080 (needs Python 3)
npm test    # checks the plan rules (needs Node 22 or later)
```

## Where things are

| File | Contents |
| --- | --- |
| `js/plan.js` | The plan, the rules and the week calculations |
| `js/app.js` | The page: scorecard, drills, charts and storage |
| `js/golfer.js` | Works out where every joint and the club are during the swing |
| `js/scene3d.js` | Draws the 3D golfer and putting green |
| `js/figures.js` | Animates and turns the pictures, with flat drawings if a device can't show 3D |
| `css/style.css` | Styles |
| `tests/` | Tests for the plan and the swing |

## License

[MIT](LICENSE). 3D drawing uses [Three.js](https://threejs.org), included in `vendor/` under its own [MIT licence](vendor/three-LICENSE.txt). *The Complete Golfer* is in the public domain in the US and [free at Project Gutenberg](https://www.gutenberg.org/ebooks/28107).
