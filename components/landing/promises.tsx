import { PROMISES } from "@/lib/landing-data";

/** The rules it keeps: six promises, each with its line. */
export function Promises() {
  return (
    <section className="promises" id="promises" aria-labelledby="pH">
      <div className="wrap">
        <h2 className="h-display" id="pH" data-reveal>
          The rules it keeps.
        </h2>
        <div className="pgrid">
          {PROMISES.map((promise, i) => (
            <div key={promise.title} className="pr" data-reveal data-d={i % 2}>
              <h3>{promise.title}</h3>
              <p>{promise.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
