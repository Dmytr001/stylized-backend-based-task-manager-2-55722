import { Component, OnInit } from '@angular/core';
import { DatePipe } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatDatepickerModule } from '@angular/material/datepicker'; // <
import { MatNativeDateModule } from '@angular/material/core'; // <
import { FormsModule } from '@angular/forms';
import { forkJoin, Observable, switchMap, timer } from 'rxjs';
import { Task } from '../task';
import { Tasks as TasksService } from '../tasks';

@Component({
  selector: 'app-tasks',
  imports: [
    FormsModule,
    DatePipe,
    MatButtonModule,
    MatCheckboxModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatDatepickerModule, // <
    MatNativeDateModule, // <
  ],
  templateUrl: './tasks.html',
  styleUrl: './tasks.css',
})
export class Tasks implements OnInit {
  tasks: Task[] = [];
  newTask: Task = {};
  isProcessing = false;

  constructor(
    private tasksService: TasksService,
  ) {
  }

  ngOnInit(): void {
    this.tasksService.index().subscribe((tasks: Task[]) => {
      this.tasks = tasks;
    });
  }

  canAddTask(): boolean {
    return Boolean(this.newTask.title?.trim()) && !this.isProcessing;
  }

  canArchiveCompleted(): boolean {
    return this.tasks.some((task) => task.completed && !task.archived);
  }

  addTask(): void {
    if (!this.canAddTask()) {
      return;
    }

    this.newTask.completed = false;
    this.newTask.archived = false;
    this.isProcessing = true;

    this.tasks.unshift(this.newTask);

    this.tasksService.post(this.newTask).subscribe((task: Task) => {
      this.newTask = {};
      this.isProcessing = false;
      this.ngOnInit();
    });
  }

  handleChange(task: Task): void {
    this.tasksService.put(task).subscribe({
      error: (err: any) => {
        alert(err);
        this.ngOnInit();
      },
    });
  }

  archiveCompleted(): void {
    const observables: Observable<any>[] = [];
    let index = 0;

    for (const task of this.tasks) {
      if (!task.completed) {
        continue;
      }

      task.archived = true;
      observables.push(
        timer(index * 100).pipe(
          switchMap(() => this.tasksService.put(task)),
        ),
      );
      index++;
    }

    if (observables.length === 0) {
      return;
    }

    // refresh page when all updates finished
    forkJoin(observables).subscribe(() => {
      this.ngOnInit();
    });
  }
}
