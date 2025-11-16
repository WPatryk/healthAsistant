#!/bin/bash

# Health Management System - Data Backup Script
# This script backs up all your health data to a timestamped archive

BACKUP_DIR="backups"
TIMESTAMP=$(date +"%Y-%m-%d_%H-%M-%S")
BACKUP_FILE="health-data-backup_${TIMESTAMP}.tar.gz"

echo "=== Health Management System Backup ==="
echo "Timestamp: ${TIMESTAMP}"
echo ""

# Create backup directory if it doesn't exist
mkdir -p "$BACKUP_DIR"

# Create compressed archive of all data
echo "Backing up data files..."
tar -czf "${BACKUP_DIR}/${BACKUP_FILE}" \
    .claude/context/ \
    data/ \
    --exclude='*.tmp' \
    --exclude='.DS_Store'

if [ $? -eq 0 ]; then
    BACKUP_SIZE=$(du -h "${BACKUP_DIR}/${BACKUP_FILE}" | cut -f1)
    echo "✅ Backup completed successfully!"
    echo "File: ${BACKUP_DIR}/${BACKUP_FILE}"
    echo "Size: ${BACKUP_SIZE}"
    echo ""

    # List recent backups
    echo "Recent backups:"
    ls -lht "$BACKUP_DIR" | head -n 6

    # Optional: Remove backups older than 90 days
    echo ""
    echo "Cleaning up old backups (>90 days)..."
    find "$BACKUP_DIR" -name "health-data-backup_*.tar.gz" -mtime +90 -delete
    echo "✅ Cleanup complete"
else
    echo "❌ Backup failed!"
    exit 1
fi

echo ""
echo "Backup recommendations:"
echo "- Store backups in multiple locations (cloud, external drive)"
echo "- Test restoration periodically"
echo "- Keep encrypted for sensitive health data"
