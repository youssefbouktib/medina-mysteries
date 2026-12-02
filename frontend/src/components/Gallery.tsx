import { Portrait, PORTRAITS } from "../art/portraits";
import { SCENES } from "../art/scenes";
import { EMOTIONS, type Pose } from "../game/emotions";

/** Art check page (open the app with ?gallery): every portrait in every pose, and every scene. Useful when swapping in PNGs. */
export function Gallery() {
  const poses: Pose[] = [...EMOTIONS, "thinking"];
  return (
    <div className="gallery">
      <h1>Art gallery</h1>
      {Object.keys(PORTRAITS).map((id) => (
        <section key={id}>
          <h2>{id}</h2>
          <div className="gallery-row">
            {poses.map((p) => (
              <figure key={p}>
                <Portrait id={id} pose={p} name={id} />
                <figcaption>{p}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      ))}
      <h2>Scenes</h2>
      <div className="gallery-scenes">
        {Object.entries(SCENES).map(([id, Scene]) => (
          <figure key={id}>
            <div className="gallery-scene">
              <Scene />
            </div>
            <figcaption>{id}</figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}
