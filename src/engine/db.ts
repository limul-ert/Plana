import { openDB, type IDBPDatabase } from 'idb'
import type { Project } from '../types'

const DB_NAME = 'plana-db'
const STORE = 'projects'

let dbPromise: Promise<IDBPDatabase> | null = null

const getDB = () => {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, 1, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORE)) {
          db.createObjectStore(STORE, { keyPath: 'id' })
        }
      },
    })
  }
  return dbPromise
}

export async function saveProjectToDB(project: Project): Promise<void> {
  const db = await getDB()
  await db.put(STORE, project)
}

export async function getAllProjectsFromDB(): Promise<Project[]> {
  const db = await getDB()
  const all = (await db.getAll(STORE)) as Project[]
  return all
    .map((p) => ({
      ...p,
      createdAt: new Date(p.createdAt),
      updatedAt: new Date(p.updatedAt),
    }))
    .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
}

export async function deleteProjectFromDB(id: string): Promise<void> {
  const db = await getDB()
  await db.delete(STORE, id)
}
