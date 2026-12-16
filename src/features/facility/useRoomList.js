import { useEffect, useMemo, useState } from "react";
export function useRoomList(rooms) {
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!notice) return undefined;
    const timer = window.setTimeout(() => setNotice(""), 4000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const all = useMemo(() => rooms || [], [rooms]);
  const outlets = useMemo(
    () => [...new Map(all.map((room) => [room.outlet_uuid, room.outlet_name])).entries()],
    [all],
  );
  return { all, outlets, notice, setNotice };
}
