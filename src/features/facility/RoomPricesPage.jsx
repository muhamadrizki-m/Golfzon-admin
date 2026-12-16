import { useRoomList } from "./useRoomList.js";
import { useCallback, useEffect, useState } from "react";
import DataState from "../../components/common/DataState.jsx";
import StatusTabs from "../../components/common/StatusTabs.jsx";
import { apiRequest } from "../../services/apiClient.js";
import { formatNumber } from "../operational/utils/dateAndMoney.js";

// "Ruangan & Harga" for management: the price per hour of each room, editable in place.
// Slots (units) and their availability are on the "Slot Ruangan" page.
const BASE = "/app/admin/rooms";

const rupiah = (value) => `Rp ${Number(value).toLocaleString("id-ID")}`;

function useRooms() {
  const [state, setState] = useState({ rooms: null, error: null, loading: true });
  const load = useCallback(async () => {
    setState((current) => ({ ...current, loading: true, error: null }));
    try {
      const { rooms } = await apiRequest(BASE);
      setState({ rooms, error: null, loading: false });
    } catch (error) {
      setState((current) => ({ ...current, error, loading: false }));
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);
  const replace = useCallback(
    (room) =>
      setState((current) => ({
        ...current,
        rooms: current.rooms.map((item) => (item.id === room.id ? room : item)),
      })),
    [],
  );
  return { ...state, reload: load, replace };
}

function PriceCell({ room, onSaved }) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const parsed = Number(value.replace(/\D/g, ""));
  const valid = Number.isSafeInteger(parsed) && parsed > 0;

  function start() {
    setValue(String(room.price_per_hour));
    setError("");
    setEditing(true);
  }

  async function save(event) {
    event.preventDefault();
    if (!valid || saving) return;
    if (parsed === Number(room.price_per_hour)) {
      setEditing(false);
      return;
    }
    setSaving(true);
    setError("");
    try {
      const { room: saved } = await apiRequest(`${BASE}/${room.id}/price`, {
        method: "PATCH",
        body: { price_per_hour: parsed },
      });
      onSaved(saved, room);
      setEditing(false);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setSaving(false);
    }
  }

  if (!editing) {
    return (
      <div className="room-price">
        <strong>{rupiah(room.price_per_hour)}</strong>
        <button className="row-action-link" onClick={start} type="button">
          Ubah harga
        </button>
      </div>
    );
  }

  return (
    <form className="room-price-form" onSubmit={save}>
      <label className="room-price-input">
        <span>Rp</span>
        <input
          aria-label={`Harga per jam ${room.room_type_name} ${room.equipment_type_name}`}
          autoFocus
          inputMode="numeric"
          onChange={(event) =>
            setValue(
              event.target.value.replace(/\D/g, "")
                ? Number(event.target.value.replace(/\D/g, "")).toLocaleString("id-ID")
                : "",
            )
          }
          onKeyDown={(event) => event.key === "Escape" && setEditing(false)}
          value={value && Number(value.replace(/\D/g, "")).toLocaleString("id-ID")}
        />
      </label>
      <div className="room-price-actions">
        <button className="cs-action" disabled={saving} onClick={() => setEditing(false)} type="button">
          Batal
        </button>
        <button className="cs-action cs-action--primary" disabled={saving || !valid} type="submit">
          {saving ? "Menyimpan…" : "Simpan"}
        </button>
      </div>
      {error && (
        <p className="cs-error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}

export default function RoomPricesPage() {
  const { rooms, error, loading, reload, replace } = useRooms();
  const [outlet, setOutlet] = useState("all");
  const { all, outlets, notice, setNotice } = useRoomList(rooms);
  const visible = outlet === "all" ? all : all.filter((room) => room.outlet_uuid === outlet);
  const groups = outlets
    .filter(([id]) => outlet === "all" || id === outlet)
    .map(([id, name]) => ({ id, name, rooms: visible.filter((room) => room.outlet_uuid === id) }));

  const tabs = [
    { id: "all", label: "Semua outlet", count: all.length },
    ...outlets.map(([id, name]) => ({
      id,
      label: name.replace(/^Golfzon\s+/i, ""),
      count: all.filter((room) => room.outlet_uuid === id).length,
    })),
  ];

  return (
    <section aria-labelledby="rooms-title" className="page-content list-page cs-page room-page">
      <header className="visually-hidden">
        <h1 id="rooms-title">Ruangan &amp; Harga</h1>
      </header>

      <DataState error={error} loading={loading && !rooms} onRetry={reload} />

      {rooms && (
        <>
          <div className="list-section list-section--card cs-panel">
            {outlets.length > 1 && (
              <div className="cs-table-filters">
                <StatusTabs label="Outlet" onChange={setOutlet} tabs={tabs} value={outlet} />
              </div>
            )}
            {notice && (
              <p className="faq-notice faq-notice--success" role="status">
                {notice}
              </p>
            )}

            {groups.map((group) => (
              <div className="room-group" key={group.id}>
                <h2>{group.name}</h2>
                <div className="table-scroll">
                  <table aria-label={`Ruangan di ${group.name}`} className="data-table list-table room-table">
                    <thead>
                      <tr>
                        <th scope="col">Ruangan</th>
                        <th scope="col">Alat</th>
                        <th className="cell-number" scope="col">
                          Jumlah slot
                        </th>
                        <th scope="col">Harga per jam</th>
                      </tr>
                    </thead>
                    <tbody>
                      {group.rooms.map((room) => (
                        <tr className={room.is_active ? undefined : "faq-row-hidden"} key={room.id}>
                          <td className="cell-strong">
                            {room.room_type_name}
                            {!room.is_active && (
                              <span className="cs-status cs-status--neutral room-inactive">Tidak dijual</span>
                            )}
                          </td>
                          <td>{room.equipment_type_name}</td>
                          <td className="cell-number">{formatNumber(room.unit_count)}</td>
                          <td>
                            <PriceCell
                              onSaved={(saved, before) => {
                                replace(saved);
                                setNotice(
                                  `Harga ${saved.room_type_name} ${saved.equipment_type_name} (${saved.outlet_name.replace(/^Golfzon\s+/i, "")}) diubah dari ${rupiah(before.price_per_hour)} menjadi ${rupiah(saved.price_per_hour)}.`,
                                );
                              }}
                              room={room}
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
            {!all.length && (
              <div className="empty-state">
                <strong>Belum ada ruangan</strong>
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
}
