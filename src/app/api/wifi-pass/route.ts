import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getKidWifiStatus } from "@/lib/wifi-pass";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const status = getKidWifiStatus(user.id);
  return NextResponse.json({ wifi_pass: status });
}
