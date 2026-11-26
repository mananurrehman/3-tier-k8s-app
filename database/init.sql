-- Create the tasks table
CREATE TABLE IF NOT EXISTS tasks (
  id          SERIAL PRIMARY KEY,
  title       VARCHAR(255) NOT NULL,
  completed   BOOLEAN      NOT NULL DEFAULT FALSE,
  created_at  TIMESTAMP    NOT NULL DEFAULT NOW()
);

-- Seed some initial tasks so the app isn't empty on first run
INSERT INTO tasks (title) VALUES
  ('Learn Kubernetes basics'),
  ('Build a 3-tier application'),
  ('Write Kubernetes manifests'),
  ('Deploy app to Minikube'),
  ('Push project to GitHub');
