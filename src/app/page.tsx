import { House } from "@/components/house";
import { Login } from "@/components/login";
import { currentUser } from "@/lib/session";

export default async function Page() {
  const userId = await currentUser();
  return userId ? <House userId={userId} /> : <Login />;
}
