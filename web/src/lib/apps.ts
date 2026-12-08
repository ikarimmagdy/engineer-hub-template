/** content/data/apps.json: the applications the team builds, shown as cards on /apps. */
export type DeployStatus = 'live' | 'down' | 'not deployed' | 'unknown';
export type TestStatus = 'passing' | 'partial' | 'failing' | 'not started' | 'unknown';
export interface AppDeployment { env: string; cluster?: string; url?: string; status: DeployStatus; checked?: string; note?: string }
export interface AppShot { file: string; caption?: string }
export interface AppCard {
  slug: string; name: string; workItem?: string; summary?: string; description?: string; stack?: string; repos?: string[];
  deployments?: AppDeployment[]; devTesting?: { status: TestStatus; summary?: string; evidence?: string };
  /** Shot files are relative to content/apps/<slug>/. */
  shots?: AppShot[];
}
export interface Apps { generated?: string; apps: AppCard[] }
