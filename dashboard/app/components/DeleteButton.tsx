"use client";

// A submit button that asks for confirmation before firing its form's action.
// Used for destructive deletes on contacts and content.
export default function DeleteButton({ label = "Delete" }: { label?: string }) {
  return (
    <button
      type="submit"
      className="btn btn-danger text-xs"
      onClick={(e) => {
        if (!confirm("Delete this? This can't be undone.")) e.preventDefault();
      }}
    >
      {label}
    </button>
  );
}
