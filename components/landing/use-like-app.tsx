export function UseLikeApp() {
  return (
    <section className="like-app" aria-labelledby="likeAppH">
      <div className="wrap">
        <h2 className="h-title" id="likeAppH" data-reveal>
          Use Pronoia like an app
        </h2>
        <div className="like-app-lines" data-reveal data-d="1">
          <p>
            <b>Android</b> Chrome menu &rarr; Add to Home screen
          </p>
          <p>
            <b>iPhone</b> Safari Share &rarr; Add to Home Screen
          </p>
        </div>
        <a className="like-app-link" href="/signin" data-reveal data-d="2">
          Sign in to add it
        </a>
      </div>
    </section>
  );
}
