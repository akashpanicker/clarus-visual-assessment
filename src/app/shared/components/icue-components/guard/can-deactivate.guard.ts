import { inject } from '@angular/core';
import { CanDeactivateFn } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { firstValueFrom } from 'rxjs';
import { ConfirmDialogComponent } from '@clarus-frontend-shared/framework';

export interface CanComponentDeactivate {
    hasUnsavedChanges: () => boolean;
}

export const canDeactivateComponentGuard: CanDeactivateFn<CanComponentDeactivate> = async (
    component: CanComponentDeactivate
) => {
    const dialog = inject(MatDialog);

    const hasUnsavedChanges = component.hasUnsavedChanges();

    if (!hasUnsavedChanges) {
        return true;
    }

    const dialogRef = dialog.open(ConfirmDialogComponent, {
        width: '500px',
        data: {
            message: 'You have unsaved changes. Are you sure you want to leave without saving?',
        },
    });

    const result = await firstValueFrom(dialogRef.afterClosed());
    return result === true;
};
