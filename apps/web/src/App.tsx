import { Chat } from "./components/Chat";
import { Footer } from "./components/Footer";
import { Header } from "./components/Header";
import { Hero } from "./components/Hero";

export function App() {
  return (
    <>
      <Header />
      <main>
        <Hero />
        <Chat />
      </main>
      <Footer />
    </>
  );
}
