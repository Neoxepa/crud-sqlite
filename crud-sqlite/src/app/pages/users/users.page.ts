import { Component, OnInit, OnDestroy } from '@angular/core';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { SQLiteService, type User } from 'src/app/services/sqlite.service';

interface FormState {
  name: string;
  email: string;
  editingId: number | null;
}

@Component({
  selector: 'app-users',
  templateUrl: './users.page.html',
  styleUrls: ['./users.page.scss'],
  standalone: false,
})
export class UsersPage implements OnInit, OnDestroy {
  users: User[] = [];
  form: FormState = this.getEmptyFormState();
  isLoading = false;
  error: string | null = null;

  private destroy$ = new Subject<void>();

  constructor(private sqliteService: SQLiteService) {}

  async ngOnInit(): Promise<void> {
    await this.initializeDatabase();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private async initializeDatabase(): Promise<void> {
    try {
      this.isLoading = true;
      await this.sqliteService.initDB();
      await this.refreshUsersList();
    } catch (err) {
      this.handleError('Erro ao inicializar banco de dados');
    } finally {
      this.isLoading = false;
    }
  }

  async onFormSubmit(): Promise<void> {
    if (this.isFormValid()) {
      this.form.editingId ? await this.persistUpdate() : await this.persistCreate();
    }
  }

  private async persistCreate(): Promise<void> {
    try {
      await this.sqliteService.addUser(this.form.name, this.form.email);
      this.resetForm();
      await this.refreshUsersList();
    } catch (err) {
      this.handleError('Erro ao adicionar usuário');
    }
  }

  private async persistUpdate(): Promise<void> {
    try {
      if (!this.form.editingId) return;
      await this.sqliteService.updateUser(
        this.form.editingId,
        this.form.name,
        this.form.email
      );
      this.resetForm();
      await this.refreshUsersList();
    } catch (err) {
      this.handleError('Erro ao atualizar usuário');
    }
  }

  loadUserForEditing(user: User): void {
    this.form = {
      name: user.name,
      email: user.email,
      editingId: user.id,
    };
  }

  async removeUser(userId: number): Promise<void> {
    try {
      await this.sqliteService.deleteUser(userId);
      await this.refreshUsersList();
    } catch (err) {
      this.handleError('Erro ao deletar usuário');
    }
  }

  get isEditing(): boolean {
    return this.form.editingId !== null;
  }

  get buttonLabel(): string {
    return this.isEditing ? 'Salvar Alterações' : 'Adicionar';
  }

  get buttonIcon(): string {
    return this.isEditing ? 'save' : 'person-add';
  }

  get buttonColor(): string {
    return this.isEditing ? 'success' : 'secondary';
  }

  private isFormValid(): boolean {
    return !!(this.form.name?.trim() && this.form.email?.trim());
  }

  private resetForm(): void {
    this.form = this.getEmptyFormState();
    this.error = null;
  }

  private getEmptyFormState(): FormState {
    return {
      name: '',
      email: '',
      editingId: null,
    };
  }

  private async refreshUsersList(): Promise<void> {
    try {
      this.users = await this.sqliteService.getUsers();
    } catch (err) {
      this.handleError('Erro ao carregar usuários');
    }
  }

  private handleError(message: string): void {
    this.error = message;
    console.error(message);
  }
}
