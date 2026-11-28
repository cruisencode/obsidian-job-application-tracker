import { Notice, Plugin, TFile, WorkspaceLeaf, normalizePath } from "obsidian";
import { JobApplicationTrackerSettings, JobApplication } from "./types";
import { DEFAULT_SETTINGS, VIEW_TYPE_JOB_TRACKER } from "./constants";
import { ApplicationService } from "./services/ApplicationService";
import { JobApplicationTrackerSettingTab } from "./settings/SettingsTab";
import { NewApplicationModal } from "./modals/NewApplicationModal";
import { UpdateStatusModal, SelectApplicationModal } from "./modals/UpdateStatusModal";
import { AddContactModal } from "./modals/AddContactModal";
import { AddInterviewModal } from "./modals/AddInterviewModal";
import { LogInterviewOutcomeModal } from "./modals/LogInterviewOutcomeModal";
import { EditApplicationModal } from "./modals/EditApplicationModal";
import { ManageApplicationModal } from "./modals/ManageApplicationModal";
import { ConfirmDeleteModal } from "./modals/ConfirmDeleteModal";
import { JobTrackerView } from "./views/JobTrackerView";

export default class JobApplicationTrackerPlugin extends Plugin {
	settings: JobApplicationTrackerSettings = Object.assign({}, DEFAULT_SETTINGS);
	appService!: ApplicationService;

	async onload() {
		await this.loadSettings();

		this.appService = new ApplicationService(this.app, this);

		// Register custom Job Tracker View
		this.registerView(
			VIEW_TYPE_JOB_TRACKER,
			(leaf) => new JobTrackerView(leaf, this)
		);

		// Ribbon icon: Opens the Job Application Tracker dashboard
		this.addRibbonIcon("briefcase", "Job Application Tracker", () => {
			void this.activateView();
		});

		// Command: Open Job Application Tracker view (default location)
		this.addCommand({
			id: "open-job-tracker-view",
			name: "Open tracker dashboard (Kanban / Table / List / Metrics)",
			callback: () => {
				void this.activateView();
			},
		});

		// Command: Open Job Application Tracker in Main Tab
		this.addCommand({
			id: "open-job-tracker-main-tab",
			name: "Open tracker dashboard in Main Center Tab",
			callback: () => {
				void this.activateView("tab");
			},
		});

		// Command: Open Job Application Tracker in Sidebar
		this.addCommand({
			id: "open-job-tracker-sidebar",
			name: "Open tracker dashboard in Sidebar",
			callback: () => {
				void this.activateView("right-sidebar");
			},
		});

		// Command: Add new job application
		this.addCommand({
			id: "add-job-application",
			name: "Add new job application",
			callback: () => {
				new NewApplicationModal(this.app, this).open();
			},
		});

		// Command: Edit application details & attachments
		this.addCommand({
			id: "edit-job-application",
			name: "Edit application details & attachments",
			callback: () => {
				this.withActiveOrSelectedApplication((app) => {
					new EditApplicationModal(this.app, this, app).open();
				});
			},
		});

		// Command: Update application status
		this.addCommand({
			id: "update-job-application-status",
			name: "Update application status",
			callback: () => {
				this.withActiveOrSelectedApplication((app) => {
					new UpdateStatusModal(this.app, this, app).open();
				});
			},
		});

		// Command: Add contact to application
		this.addCommand({
			id: "add-contact-to-application",
			name: "Add contact to application",
			callback: () => {
				this.withActiveOrSelectedApplication((app) => {
					new AddContactModal(this.app, this, app).open();
				});
			},
		});

		// Command: Add interview to application
		this.addCommand({
			id: "add-interview-to-application",
			name: "Add interview to application",
			callback: () => {
				this.withActiveOrSelectedApplication((app) => {
					new AddInterviewModal(this.app, this, app).open();
				});
			},
		});

		// Command: Log interview outcome / debrief
		this.addCommand({
			id: "log-interview-outcome",
			name: "Log interview outcome / debrief",
			callback: () => {
				this.withActiveOrSelectedApplication((app) => {
					new LogInterviewOutcomeModal(this.app, this, app).open();
				});
			},
		});

		// Command: Manage application contacts & interviews
		this.addCommand({
			id: "manage-job-application",
			name: "Manage application (Contacts, Interviews & Details)",
			callback: () => {
				this.withActiveOrSelectedApplication((app) => {
					new ManageApplicationModal(this.app, this, app).open();
				});
			},
		});

		// Command: Delete application
		this.addCommand({
			id: "delete-job-application",
			name: "Delete application note",
			callback: () => {
				this.withActiveOrSelectedApplication((app) => {
					new ConfirmDeleteModal(
						this.app,
						`Delete ${app.company}?`,
						`Are you sure you want to delete the application note for "${app.company} - ${app.role}"? This will move the file to trash.`,
						"Delete Application",
						async () => {
							const file = this.appService.resolveFile(app.filePath);
							if (file instanceof TFile) {
								await this.appService.deleteApplication(file);
							}
						}
					).open();
				});
			},
		});

		// Settings tab
		this.addSettingTab(new JobApplicationTrackerSettingTab(this.app, this));

		// Invalidate application cache on tracked vault and metadata changes
		this.registerEvent(
			this.app.metadataCache.on("changed", (file) => {
				if (file instanceof TFile && this.appService.isTrackedFile(file)) {
					this.appService.invalidateCache();
				}
			})
		);
		this.registerEvent(
			this.app.vault.on("create", (file) => {
				if (file instanceof TFile && this.appService.isTrackedFile(file)) {
					this.appService.invalidateCache();
				}
			})
		);
		this.registerEvent(
			this.app.vault.on("delete", (file) => {
				if (file instanceof TFile && this.appService.isTrackedFile(file)) {
					this.appService.invalidateCache();
				}
			})
		);
		this.registerEvent(
			this.app.vault.on("rename", (file, oldPath) => {
				const appFolder = normalizePath(this.settings.trackerFolderPath);
				if (
					(file instanceof TFile && this.appService.isTrackedFile(file)) ||
					oldPath.startsWith(appFolder + "/")
				) {
					this.appService.invalidateCache();
				}
			})
		);
	}

	async activateView(location?: "tab" | "right-sidebar" | "left-sidebar") {
		const { workspace } = this.app;
		const targetLocation = location || this.settings.openViewLocation || "tab";

		let leaf: WorkspaceLeaf | null = null;
		const leaves = workspace.getLeavesOfType(VIEW_TYPE_JOB_TRACKER);

		if (leaves.length > 0) {
			leaf = leaves[0];
		} else {
			if (targetLocation === "tab") {
				// Open as a full center tab in main workspace
				leaf = workspace.getLeaf("tab");
			} else if (targetLocation === "left-sidebar") {
				leaf = workspace.getLeftLeaf(false);
			} else {
				leaf = workspace.getRightLeaf(false);
			}

			// If sidebar leaf creation returned null, fallback to a tab
			if (!leaf) {
				leaf = workspace.getLeaf("tab");
			}

			if (leaf) {
				await leaf.setViewState({ type: VIEW_TYPE_JOB_TRACKER, active: true });
			}
		}

		if (leaf) {
			await workspace.revealLeaf(leaf);
		} else {
			new Notice("Could not open Job Tracker view in the current workspace.");
		}
	}

	/**
	 * Helper to get the JobApplication object if the currently active file is a tracked application.
	 */
	getActiveApplication(): JobApplication | null {
		const activeFile = this.app.workspace.getActiveFile();
		if (activeFile instanceof TFile) {
			return this.appService.getApplicationFromCache(activeFile);
		}
		return null;
	}

	/**
	 * Helper that ensures a JobApplication is provided before executing an action.
	 * If the active file is a tracked application, it is used immediately.
	 * Otherwise, prompts the user with SelectApplicationModal to choose one.
	 */
	withActiveOrSelectedApplication(action: (app: JobApplication) => void): void {
		const activeApp = this.getActiveApplication();
		if (activeApp) {
			action(activeApp);
			return;
		}

		const applications = this.appService.getAllApplications();
		if (applications.length === 0) {
			new Notice("No job applications found. Create one first!");
			return;
		}

		new SelectApplicationModal(
			this.app,
			this,
			(selectedApp) => {
				action(selectedApp);
			},
			applications
		).open();
	}

	/**
	 * Checks whether the Job Tracker main view is currently open in the main center workspace section.
	 */
	isTrackerViewOpenInMain(): boolean {
		const leaves = this.app.workspace.getLeavesOfType(VIEW_TYPE_JOB_TRACKER);
		return leaves.some((leaf) => leaf.getRoot() === this.app.workspace.rootSplit);
	}

	onunload() {}

	async loadSettings() {
		const data = (await this.loadData()) as Partial<JobApplicationTrackerSettings> | null;
		this.settings = {
			trackerFolderPath: data?.trackerFolderPath ?? DEFAULT_SETTINGS.trackerFolderPath,
			createApplicationFolders: data?.createApplicationFolders ?? DEFAULT_SETTINGS.createApplicationFolders,
			relatedFilesStorage: data?.relatedFilesStorage === "application-specific"
				? "application-specific"
				: DEFAULT_SETTINGS.relatedFilesStorage,
			interviewNotesFolderPath: data?.interviewNotesFolderPath ?? DEFAULT_SETTINGS.interviewNotesFolderPath,
			attachmentsFolderPath: data?.attachmentsFolderPath ?? DEFAULT_SETTINGS.attachmentsFolderPath,
			statuses: Array.isArray(data?.statuses) && data.statuses.length > 0
				? [...data.statuses]
				: [...DEFAULT_SETTINGS.statuses],
			defaultStatus: data?.defaultStatus ?? DEFAULT_SETTINGS.defaultStatus,
			interviewPrepTemplate: data?.interviewPrepTemplate ?? DEFAULT_SETTINGS.interviewPrepTemplate,
			defaultSourceOptions: Array.isArray(data?.defaultSourceOptions) && data.defaultSourceOptions.length > 0
				? [...data.defaultSourceOptions]
				: [...DEFAULT_SETTINGS.defaultSourceOptions],
			defaultApplicationTypes: Array.isArray(data?.defaultApplicationTypes) && data.defaultApplicationTypes.length > 0
				? [...data.defaultApplicationTypes]
				: [...DEFAULT_SETTINGS.defaultApplicationTypes],
			openViewLocation: data?.openViewLocation ?? DEFAULT_SETTINGS.openViewLocation,
		};
	}

	async saveSettings() {
		await this.saveData(this.settings);
		this.appService?.invalidateCache();
		for (const leaf of this.app.workspace.getLeavesOfType(VIEW_TYPE_JOB_TRACKER)) {
			if (leaf.view instanceof JobTrackerView) {
				leaf.view.loadAndRender();
			}
		}
	}
}
