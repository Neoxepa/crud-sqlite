import { Capacitor } from '@capacitor/core';
import {
  CapacitorSQLite,
  SQLiteDBConnection,
} from '@capacitor-community/sqlite';
import { Injectable } from '@angular/core';

export interface User {
  id: number;
  name: string;
  email: string;
}

interface StorageStrategy {
  init(): Promise<void>;
  create(user: Omit<User, 'id'>): Promise<void>;
  read(): Promise<User[]>;
  update(id: number, user: Omit<User, 'id'>): Promise<void>;
  delete(id: number): Promise<void>;
}

class SQLiteStorage implements StorageStrategy {
  constructor(private db: SQLiteDBConnection) {}

  async init(): Promise<void> {
    await this.db.open();
    await this.db.execute(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT NOT NULL
      )
    `);
  }

  async create(user: Omit<User, 'id'>): Promise<void> {
    const { name, email } = user;
    await this.db.run(
      'INSERT INTO users (name, email) VALUES (?, ?)',
      [name, email]
    );
  }

  async read(): Promise<User[]> {
    const res = await this.db.query('SELECT * FROM users');
    return res.values || [];
  }

  async update(id: number, user: Omit<User, 'id'>): Promise<void> {
    const { name, email } = user;
    await this.db.run(
      'UPDATE users SET name = ?, email = ? WHERE id = ?',
      [name, email, id]
    );
  }

  async delete(id: number): Promise<void> {
    await this.db.run('DELETE FROM users WHERE id = ?', [id]);
  }
}

class MemoryStorage implements StorageStrategy {
  private users: User[] = [];
  private nextId = 1;

  async init(): Promise<void> {
    this.users = [];
    this.nextId = 1;
  }

  async create(user: Omit<User, 'id'>): Promise<void> {
    this.users.push({ ...user, id: this.nextId++ });
  }

  async read(): Promise<User[]> {
    return [...this.users];
  }

  async update(id: number, user: Omit<User, 'id'>): Promise<void> {
    const index = this.users.findIndex(u => u.id === id);
    if (index !== -1) {
      this.users[index] = { ...this.users[index], ...user };
    }
  }

  async delete(id: number): Promise<void> {
    this.users = this.users.filter(u => u.id !== id);
  }
}

@Injectable({
  providedIn: 'root',
})
export class SQLiteService {
  private storage!: StorageStrategy;
  private isInitialized = false;

  async initDB(): Promise<void> {
    if (this.isInitialized) return;

    try {
      this.storage = await this.createStorageStrategy();
      await this.storage.init();
      this.isInitialized = true;
    } catch (error) {
      console.error('Erro ao inicializar banco de dados:', error);
      this.storage = new MemoryStorage();
      await this.storage.init();
    }
  }

  private async createStorageStrategy(): Promise<StorageStrategy> {
    const isWeb = Capacitor.getPlatform() === 'web';
    const pluginAvailable = (CapacitorSQLite as any)?.createConnection;

    if (isWeb || !pluginAvailable) {
      console.warn('Usando armazenamento em memória');
      return new MemoryStorage();
    }

    const dbConn = (await CapacitorSQLite.createConnection({
      database: 'users_db',
      version: 1,
      encrypted: false,
      mode: 'no-encryption',
      readonly: false,
    })) as unknown as SQLiteDBConnection;

    if (!dbConn) {
      throw new Error('Falha ao criar conexão com banco de dados');
    }

    return new SQLiteStorage(dbConn);
  }

  async addUser(name: string, email: string): Promise<void> {
    this.validateUserData(name, email);
    await this.storage.create({ name, email });
  }

  async getUsers(): Promise<User[]> {
    return await this.storage.read();
  }

  async updateUser(
    id: number,
    name: string,
    email: string
  ): Promise<void> {
    this.validateUserData(name, email);
    await this.storage.update(id, { name, email });
  }

  async deleteUser(id: number): Promise<void> {
    await this.storage.delete(id);
  }

  private validateUserData(name: string, email: string): void {
    if (!name?.trim()) {
      throw new Error('Nome é obrigatório');
    }
    if (!email?.trim()) {
      throw new Error('Email é obrigatório');
    }
  }
}
