import { chatCopy, chatStatus } from "../content/chat";
import { photoUrl } from "../content/files";
import { profile } from "../content/profile";
import { SilhouetteIcon } from "./icons";

export function Hero() {
  return (
    <section className="hero" aria-labelledby="profile-name">
      <div className="portrait">
        <div className="portrait-ring">
          {photoUrl === undefined ? (
            <SilhouetteIcon />
          ) : (
            <img src={photoUrl} alt={`Photo of ${profile.name}`} />
          )}
        </div>
        <p className={`status status-${chatStatus}`}>{chatCopy.status}</p>
      </div>
      <h1 id="profile-name">{profile.name}</h1>
    </section>
  );
}
