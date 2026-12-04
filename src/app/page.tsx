// Home: send everyone to the dashboard (the app layout redirects to /login when signed out).
import { redirect } from "next/navigation";

export default function Home() {
  redirect("/dashboard");
}
