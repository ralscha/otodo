import { Component, inject, OnInit, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { TodoService } from '../../service/todo.service';
import { RouterLink } from '@angular/router';
import {
  IonButtons,
  IonContent,
  IonFab,
  IonFabButton,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonMenuButton,
  IonRefresher,
  IonRefresherContent,
  IonRouterLink,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';

@Component({
  selector: 'app-list',
  templateUrl: './list.page.html',
  styleUrls: ['./list.page.scss'],
  imports: [
    RouterLink,
    IonRouterLink,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonItem,
    IonButtons,
    IonMenuButton,
    IonRefresher,
    IonRefresherContent,
    IonList,
    IonLabel,
    IonFab,
    IonFabButton,
    IonIcon,
  ],
})
export class ListPage implements OnInit {
  readonly todoService = inject(TodoService);
  readonly todayOnly = signal(false);
  readonly pending = this.todoService.pending;

  completedToday(todo: { completedAt?: number }): boolean {
    return !!todo.completedAt && new Date(todo.completedAt).toDateString() === new Date().toDateString();
  }

  todos = toSignal(this.todoService.getTodos(), { initialValue: [] });

  ngOnInit(): void {
    void this.todoService.requestSync().catch(() => undefined);
  }

  refresh(event: Event): void {
    void this.todoService.requestSync().catch(() => undefined).finally(() => (event as CustomEvent).detail.complete());
  }
}
