import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

export const DeleteMessageDialog = ({
  open,
  onOpenChange,
  messageToDelete,
  onCancel,
  onConfirm,
}) => {
  const hasError = Boolean(messageToDelete?.error);

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="z-[100] rounded-3xl border-border/80">
        <AlertDialogHeader>
          <AlertDialogTitle>
            {hasError ? 'Delete Failed' : 'Delete message?'}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {hasError
              ? messageToDelete.error
              : 'Are you sure you want to delete this message? This action cannot be undone.'}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={onCancel} className="rounded-xl">
            {hasError ? 'OK' : 'Cancel'}
          </AlertDialogCancel>
          {!hasError && (
            <AlertDialogAction
              onClick={() => onConfirm(messageToDelete.id)}
              className="rounded-xl bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          )}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};
