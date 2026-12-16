import { useRoomList } from "./useRoomList.js";
import { useCallback, useEffect, useMemo, useState } from "react";
import DataState from "../../components/common/DataState.jsx";
import StatusTabs from "../../components/common/StatusTabs.jsx";
import { apiRequest } from "../../services/apiClient.js";
import { formatNumber } from "../operational/utils/dateAndMoney.js";

// "Slot Ruangan": one table of every slot (unit). Add, rename and remove slots here.
// Booking capacity everywhere is the number of slots, so a new slot is bookable at once.
// Only a slot that was never booked can be removed (the API enforces this too).
const BASE = "/app/admin/rooms";
const CODE_PATTERN = /^[A-Z0-9][A-Z0-9-]{1,39}$/;
const shortOutlet = (name) => name.replace(/^Golfzon\s+/i, "");
const normalizeCode = (value) =>
  value
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, "")
    .slice(0, 40);
const roomLabel = (room) => `${room.room_type_name} · ${room.equipment_type_name}`;

function useSlots() {
  const [state, setState] = useState({ rooms: null, units: {}, error: null, loading: true });
  const load = useCallback(async () => {
    setState((current) => ({ ...current, loading: true, error: null }));
    try {
      const { rooms } = await apiRequest(BASE);
      const details = await Promise.all(rooms.map((room) => apiRequest(`${BASE}/${room.id}/units`)));
      setState({
        rooms,
        units: Object.fromEntries(details.map((detail, index) => [rooms[index].id, detail])),
        error: null,
        loading: false,
      });
    } catch (error) {
      setState((current) => ({ ...current, error, loading: false }));
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);
  // Every slot change returns the room's fresh slot list.
  const apply = useCallback(
    (roomId, detail) =>
      setState((current) => ({
        ...current,
        rooms: current.rooms.map((room) => (room.id === roomId && detail.room ? detail.room : room)),
        units: { ...current.units, [roomId]: detail },
      })),
    [],
  );
  return { ...state, reload: load, apply };
}

function AddSlotForm({ rooms, units, defaultRoomId, onCancel, onSaved }) {
  const [roomId, setRoomId] = useState(defaultRoomId || rooms[0]?.id || "");
  const [code, setCode] = useState(units[roomId]?.next_code || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  function pickRoom(id) {
    setRoomId(id);
    setCode(units[id]?.next_code || "");
  }

  async function submit(event) {
    event.preventDefault();
    if (!CODE_PATTERN.test(code) || saving) return;
    setSaving(true);
    setError("");
    try {
      onSaved(roomId, await apiRequest(`${BASE}/${roomId}/units`, { method: "POST", body: { code } }));
    } catch (failure) {
      setError(failure.message);
      setSaving(false);
    }
  }

  return (
    <form className="slot-add-form" onSubmit={submit}>
      <label className="filter-field">
        <span className="filter-label">Ruangan</span>
        <select onChange={(event) => pickRoom(event.target.value)} value={roomId}>
          {rooms.map((room) => (
            <option key={room.id} value={room.id}>
              {shortOutlet(room.outlet_name)} — {roomLabel(room)}
            </option>
          ))}
        </select>
      </label>
      <label className="filter-field">
        <span className="filter-label">Kode slot</span>
        <input
          autoFocus
          onChange={(event) => setCode(normalizeCode(event.target.value))}
          onKeyDown={(event) => event.key === "Escape" && onCancel()}
          placeholder="Contoh: KUN-OPEN-GDR-09"
          value={code}
        />
      </label>
      <div className="slot-add-actions">
        <button className="cs-action" disabled={saving} onClick={onCancel} type="button">
          Batal
        </button>
        <button
          className="cs-action cs-action--primary"
          disabled={saving || !CODE_PATTERN.test(code)}
          type="submit"
        >
          {saving ? "Menyimpan…" : "Simpan"}
        </button>
      </div>
      {error && (
        <p className="cs-error slot-add-error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}

function SlotRow({ slot, onChanged }) {
  const [mode, setMode] = useState("view"); // view | edit | confirm
  const [code, setCode] = useState(slot.code);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const canDelete = slot.booking_count === 0;
  const url = `${BASE}/${slot.room.id}/units/${slot.id}`;

  async function run(request) {
    setBusy(true);
    setError("");
    try {
      const detail = await request();
      setMode("view");
      onChanged(slot.room.id, detail);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  function save(event) {
    event.preventDefault();
    if (!CODE_PATTERN.test(code) || busy) return undefined;
    if (code === slot.code) return setMode("view");
    return run(() => apiRequest(url, { method: "PATCH", body: { code } }));
  }

  return (
    <tr>
      <td className="cell-strong slot-code">
        {mode === "edit" ? (
          <form className="slot-inline-form" id={`slot-form-${slot.id}`} onSubmit={save}>
            <input
              aria-label={`Kode baru untuk slot ${slot.code}`}
              autoFocus
              onChange={(event) => setCode(normalizeCode(event.target.value))}
              onKeyDown={(event) => event.key === "Escape" && setMode("view")}
              value={code}
            />
          </form>
        ) : (
          slot.code
        )}
        {error && (
          <p className="cs-error slot-row-error" role="alert">
            {error}
          </p>
        )}
      </td>
      <td>{shortOutlet(slot.room.outlet_name)}</td>
      <td>{slot.room.room_type_name}</td>
      <td>{slot.room.equipment_type_name}</td>
      <td>
        <span className={`status-badge ${slot.in_use ? "status-badge--warning" : "status-badge--success"}`}>
          {slot.in_use ? "Dipakai" : "Kosong"}
        </span>
      </td>
      <td className="cell-number">{slot.booking_count ? formatNumber(slot.booking_count) : "—"}</td>
      <td className="slot-actions">
        {mode === "edit" && (
          <>
            <button className="row-action-link" disabled={busy} onClick={() => setMode("view")} type="button">
              Batal
            </button>
            <button
              className="row-action-link"
              disabled={busy || !CODE_PATTERN.test(code)}
              form={`slot-form-${slot.id}`}
              type="submit"
            >
              {busy ? "Menyimpan…" : "Simpan"}
            </button>
          </>
        )}
        {mode === "confirm" && (
          <>
            <span className="slot-confirm-text">Hapus slot ini?</span>
            <button className="row-action-link" disabled={busy} onClick={() => setMode("view")} type="button">
              Batal
            </button>
            <button
              className="row-action-link row-action-link--danger"
              disabled={busy}
              onClick={() => run(() => apiRequest(url, { method: "DELETE" }))}
              type="button"
            >
              {busy ? "Menghapus…" : "Ya, hapus"}
            </button>
          </>
        )}
        {mode === "view" && (
          <>
            <button
              className="row-action-link"
              onClick={() => {
                setCode(slot.code);
                setMode("edit");
              }}
              type="button"
            >
              Ubah
            </button>
            {canDelete && (
              <button
                className="row-action-link row-action-link--danger"
                onClick={() => setMode("confirm")}
                type="button"
              >
                Hapus
              </button>
            )}
          </>
        )}
      </td>
    </tr>
  );
}

export default function RoomSlotsPage() {
  const { rooms, units, error, loading, reload, apply } = useSlots();
  const [outlet, setOutlet] = useState("all");
  const [adding, setAdding] = useState(false);
  const { all, outlets, notice, setNotice } = useRoomList(rooms);
  const slots = useMemo(
    () => all.flatMap((room) => (units[room.id]?.units || []).map((unit) => ({ ...unit, room }))),
    [all, units],
  );
  const visibleRooms = outlet === "all" ? all : all.filter((room) => room.outlet_uuid === outlet);
  const visible = outlet === "all" ? slots : slots.filter((slot) => slot.room.outlet_uuid === outlet);
  const tabs = [
    { id: "all", label: "Semua outlet", count: slots.length },
    ...outlets.map(([id, name]) => ({
      id,
      label: shortOutlet(name),
      count: slots.filter((slot) => slot.room.outlet_uuid === id).length,
    })),
  ];

  const changed = (roomId, detail) => {
    apply(roomId, detail);
    if (detail.message) setNotice(detail.message);
  };

  return (
    <section aria-labelledby="slots-title" className="page-content list-page cs-page room-page">
      <header className="visually-hidden">
        <h1 id="slots-title">Slot Ruangan</h1>
      </header>

      <DataState error={error} loading={loading && !rooms} onRetry={reload} />

      {rooms && (
        <div className="list-section list-section--card cs-panel">
          <div className="slot-toolbar">
            {outlets.length > 1 ? (
              <StatusTabs label="Outlet" onChange={setOutlet} tabs={tabs} value={outlet} />
            ) : (
              <span />
            )}
            <button className="row-action-link" type="button" disabled={loading} onClick={reload}>
              {loading ? "Memuat…" : "Perbarui status"}
            </button>
            {!adding && all.length > 0 && (
              <button className="primary-pill" onClick={() => setAdding(true)} type="button">
                + Tambah slot
              </button>
            )}
          </div>

          {adding && (
            <AddSlotForm
              defaultRoomId={visibleRooms[0]?.id}
              onCancel={() => setAdding(false)}
              onSaved={(roomId, detail) => {
                setAdding(false);
                changed(roomId, detail);
              }}
              rooms={visibleRooms.length ? visibleRooms : all}
              units={units}
            />
          )}
          {notice && (
            <p className="faq-notice faq-notice--success" role="status">
              {notice}
            </p>
          )}

          <div className="table-scroll">
            <table aria-label="Daftar slot ruangan" className="data-table list-table slot-table">
              <thead>
                <tr>
                  <th scope="col">Kode slot</th>
                  <th scope="col">Outlet</th>
                  <th scope="col">Ruangan</th>
                  <th scope="col">Alat</th>
                  <th scope="col">Pemakaian saat ini</th>
                  <th className="cell-number" scope="col">
                    Riwayat booking
                  </th>
                  <th scope="col">
                    <span className="visually-hidden">Aksi</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {visible.map((slot) => (
                  <SlotRow key={slot.id} onChanged={changed} slot={slot} />
                ))}
              </tbody>
            </table>
          </div>
          {!visible.length && (
            <div className="empty-state">
              <strong>Belum ada slot</strong>
            </div>
          )}
          <p className="slot-footnote">
            Dipakai sejak check-in hingga check-out. Slot kosong bisa sudah dipesan untuk jam tertentu. Slot
            dengan riwayat booking hanya bisa diubah kodenya.
          </p>
        </div>
      )}
    </section>
  );
}
