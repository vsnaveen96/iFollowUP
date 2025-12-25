import { useState, useEffect } from 'react';
import { ref, onValue, push, update, remove } from 'firebase/database';
import { db } from '../../../firebase-config';
import { Task } from '../../../types';
import { calculateNextDate } from '../utils/recurrence';

export const useTaskManager = (userUid: string) => {
    const [tasks, setTasks] = useState<Task[]>([]);

    useEffect(() => {
        const tasksRef = ref(db, `users/${userUid}/personalTasks`);
        const unsubscribe = onValue(tasksRef, (snapshot) => {
            const data = snapshot.val();
            if (data) setTasks(Object.keys(data).map(key => ({ id: key, ...data[key] })));
            else setTasks([]);
        });
        return () => unsubscribe();
    }, [userUid]);

    const addTask = async (text: string, dueDate: string, category: string, recurrence: string) => {
        const baseTask = { 
            text, 
            completed: false, 
            category: category || null, 
            recurrence: recurrence === 'None' ? null : recurrence 
        };

        if (recurrence !== 'None' && dueDate) {
            // Batch Generation
            const recurrenceId = Date.now().toString() + Math.random().toString(36).substr(2, 9);
            const updates: any = {};
            let currentBatchDate = dueDate;
            
            for(let i=0; i<15; i++) {
                const newRef = push(ref(db, `users/${userUid}/personalTasks`));
                updates[newRef.key as string] = {
                    ...baseTask,
                    dueDate: currentBatchDate,
                    recurrenceId: recurrenceId
                };
                currentBatchDate = calculateNextDate(currentBatchDate, recurrence);
            }
            await update(ref(db, `users/${userUid}/personalTasks`), updates);
        } else {
            await push(ref(db, `users/${userUid}/personalTasks`), { ...baseTask, dueDate: dueDate || null });
        }
    };

    const updateTask = async (id: string, text: string, dueDate: string, category: string, recurrence: string) => {
        await update(ref(db, `users/${userUid}/personalTasks/${id}`), { 
            text, 
            dueDate: dueDate || null,
            category: category || null,
            recurrence: recurrence === 'None' ? null : recurrence
        });
    };

    const toggleTask = async (task: Task) => {
        // Toggle status
        await update(ref(db, `users/${userUid}/personalTasks/${task.id}`), { completed: !task.completed });

        // Recurrence maintenance
        if (!task.completed && task.recurrenceId && task.recurrence) {
            const series = tasks.filter(t => t.recurrenceId === task.recurrenceId);
            const futureTasksCount = series.filter(t => new Date(t.dueDate || 0) > new Date(task.dueDate || 0)).length;
            
            if (futureTasksCount < 15) {
                series.sort((a, b) => (new Date(b.dueDate || 0).getTime()) - (new Date(a.dueDate || 0).getTime()));
                const lastTask = series[0];
                
                if (lastTask && lastTask.dueDate) {
                    const nextDateStr = calculateNextDate(lastTask.dueDate, task.recurrence);
                    
                    await push(ref(db, `users/${userUid}/personalTasks`), {
                        text: task.text,
                        completed: false,
                        dueDate: nextDateStr,
                        category: task.category,
                        recurrence: task.recurrence,
                        recurrenceId: task.recurrenceId
                    });
                }
            }
        }
    };

    const deleteTask = async (id: string) => {
        await remove(ref(db, `users/${userUid}/personalTasks/${id}`));
    };

    const deleteSeries = async (recurrenceId: string) => {
        const series = tasks.filter(t => t.recurrenceId === recurrenceId);
        const updates: any = {};
        series.forEach(t => updates[t.id] = null);
        await update(ref(db, `users/${userUid}/personalTasks`), updates);
    };

    const clearCompleted = async () => {
        const completed = tasks.filter(t => t.completed);
        await Promise.all(completed.map(t => remove(ref(db, `users/${userUid}/personalTasks/${t.id}`))));
    };

    return { tasks, addTask, updateTask, toggleTask, deleteTask, deleteSeries, clearCompleted };
};
