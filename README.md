# SyncDoc – A Collaborative Document Engine with AST-Based Conflict Resolution

## Project Overview

SyncDoc is a real-time collaborative editing system built to manage synchronization conflicts when several users work on the same document at once.

In conventional collaborative editors, simultaneous edits can lead to destructive overwrites and inconsistent document states.

SyncDoc tackles this through a structured document model, live synchronization, and smart conflict resolution.

## Problem Statement

Editors that support multiple users often run into destructive overwrites and sync conflicts.

Merging plain text alone falls short for structured documents made up of paragraphs, headings, code blocks, and lists.

Consider this scenario:

- User A appends a new paragraph.
- User B, at the same moment, inserts a code block.
- Both contributions need to be synchronized with neither user's work being lost.

SyncDoc is designed to keep the document's structure intact and ensure every connected user sees consistent updates.

## Project Objectives

- Enable real-time collaborative editing.
- Let multiple users work on a single shared document.
- Model document content as an Abstract Syntax Tree (AST).
- Manage concurrent modifications gracefully.
- Avoid destructive overwrites and data loss.
- Keep the document state consistent for all users.

## Core Technologies and Concepts

- **Yjs:** A CRDT-based framework that powers collaborative editing.
- **WebSockets:** Persistent, two-way channels for real-time communication.
- **AST:** A structured, tree-based representation of document content.
- **Conflict Resolution:** Reconciling edits that happen simultaneously.
- **Real-Time Synchronization:** Propagating document changes across users instantly.

## Proposed Workflow

1. Multiple users join a shared document.
2. Users edit the document at the same time.
3. Each change is captured as a document update.
4. Updates are broadcast and synchronized across connected clients.
5. Concurrent changes are merged and reconciled.
6. Every user receives the final, consistent document state.

## Expected Outcome

A collaborative document engine where multiple users can edit structured documents together, with minimal conflicts, preserved document structure, and protection against accidental data loss.

## Project Status

Currently in the early development and architecture exploration stage.

Further features and implementation details will be documented as the project evolves.

---

**Project:** SyncDoc  
**Domain:** Collaborative Systems  
**Focus:** Real-Time Collaboration and AST-Based Conflict Resolution