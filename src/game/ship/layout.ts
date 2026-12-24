import { ROOM_DEFINITIONS, ROOM_SLOTS } from '../../data/blueprints';
import { RoomId, RoomInstance } from '../types';

export const ROOM_W = 280;
export const ROOM_H = 190;
export const ROOM_GAP = 16;

export function getRoomRect(room: RoomInstance): {
  x: number;
  y: number;
  w: number;
  h: number;
  floorY: number;
  centerX: number;
} {
  const x = 60 + room.col * (ROOM_W + ROOM_GAP);
  const y = 70 + room.row * (ROOM_H + ROOM_GAP);
  return {
    x,
    y,
    w: ROOM_W,
    h: ROOM_H,
    floorY: y + ROOM_H - 22,
    centerX: x + ROOM_W / 2,
  };
}

export function createStarterRooms(): RoomInstance[] {
  return ROOM_SLOTS.map((slot) => {
    const id = slot.preferred as RoomId;
    const def = ROOM_DEFINITIONS[id];
    return {
      id,
      col: slot.col,
      row: slot.row,
      unlocked: def.starter,
      powered: def.starter,
      hull: 100,
    };
  });
}

export function areRoomsAdjacent(a: RoomInstance, b: RoomInstance): boolean {
  return Math.abs(a.col - b.col) + Math.abs(a.row - b.row) === 1;
}

export function findRoomPath(
  rooms: RoomInstance[],
  fromId: RoomId,
  toId: RoomId
): RoomId[] | null {
  if (fromId === toId) return [fromId];
  const unlocked = rooms.filter((r) => r.unlocked);
  const start = unlocked.find((r) => r.id === fromId);
  const goal = unlocked.find((r) => r.id === toId);
  if (!start || !goal) return null;

  const queue: RoomId[][] = [[fromId]];
  const visited = new Set<RoomId>([fromId]);

  while (queue.length > 0) {
    const path = queue.shift()!;
    const currentId = path[path.length - 1];
    const current = unlocked.find((r) => r.id === currentId);
    if (!current) continue;
    for (const next of unlocked) {
      if (visited.has(next.id)) continue;
      if (areRoomsAdjacent(current, next)) {
        const newPath = [...path, next.id];
        if (next.id === toId) return newPath;
        visited.add(next.id);
        queue.push(newPath);
      }
    }
  }
  return null;
}

export function calculatePowerUsage(rooms: RoomInstance[]): number {
  return rooms
    .filter((r) => r.unlocked && r.powered)
    .reduce((sum, r) => sum + ROOM_DEFINITIONS[r.id].powerDraw, 0);
}
