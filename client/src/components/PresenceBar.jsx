export default function PresenceBar({ users }) {
  return (
    <div className="presence-bar" aria-label="People in this document">
      {users.map((user) => (
        <span
          key={user.clientId}
          className="chip"
          style={{ background: user.color }}
        >
          {user.name}
          {user.isMe ? " (you)" : ""}
        </span>
      ))}
    </div>
  );
}
