/** Chaves estrangeiras extraídas das migrations. Servem só para montar relações no banco local. */
export const FOREIGN_KEYS: Record<string, Record<string, string>> = {
  analysis_images: {
    analysis_run_id: "analysis_runs",
  },
  analysis_runs: {
    product_id: "products_master",
  },
  assets: {
    member_id: "family_members",
  },
  bills_checklist: {
    bank_account_id: "bank_accounts",
    transaction_id: "transactions",
  },
  comparison_snapshots: {
    analysis_run_id: "analysis_runs",
    product_id: "products_master",
  },
  competitor_matches: {
    analysis_run_id: "analysis_runs",
    competitor_product_id: "products_master",
    reference_product_id: "products_master",
  },
  demand_attachments: {
    demand_id: "demands",
  },
  dividends: {
    investment_id: "investments",
  },
  finance_documents: {
    linked_bill_id: "bills_checklist",
  },
  forum_posts: {
    topic_id: "forum_topics",
  },
  health_family_interactions: {
    contact_id: "health_family_contacts",
  },
  health_medication_logs: {
    medication_id: "health_medications",
  },
  health_medications: {
    treatment_id: "health_treatments",
  },
  inflation_metrics: {
    product_id: "products_master",
  },
  ingredient_profiles: {
    product_id: "products_master",
  },
  installments: {
    category_id: "categories",
    member_id: "family_members",
  },
  investments: {
    member_id: "family_members",
  },
  nutrition_facts: {
    product_id: "products_master",
  },
  onc_movimentacoes: {
    processo_id: "onc_processos_salvos",
  },
  onc_prazos_processuais: {
    processo_id: "onc_processos_salvos",
  },
  onc_processos_favoritos: {
    processo_id: "onc_processos_salvos",
  },
  price_observations: {
    product_id: "products_master",
    retailer_id: "retailers",
  },
  product_aliases: {
    product_id: "products_master",
  },
  product_images: {
    product_id: "products_master",
  },
  recommendation_logs: {
    analysis_run_id: "analysis_runs",
  },
  scratch_attachments: {
    scratch_note_id: "scratch_notes",
  },
  transactions: {
    account_id: "bank_accounts",
    bank_account_id: "bank_accounts",
    category_id: "categories",
    linked_bill_id: "bills_checklist",
    member_id: "family_members",
  },
  travel_agent_analyses: {
    search_history_id: "travel_search_history",
  },
  user_saved_products: {
    product_id: "products_master",
  },
  wonc_access_restriction_rules: {
    class_id: "wonc_archival_classes",
    metadata_id: "wonc_archival_metadata",
  },
  wonc_archival_bindings: {
    default_class_id: "wonc_archival_classes",
    default_rule_id: "wonc_retention_rules",
    unit_id: "wonc_units",
  },
  wonc_archival_class_versions: {
    class_id: "wonc_archival_classes",
  },
  wonc_archival_classes: {
    parent_id: "wonc_archival_classes",
  },
  wonc_archival_events: {
    document_id: "wonc_documents",
    metadata_id: "wonc_archival_metadata",
    process_id: "wonc_processes",
    unit_id: "wonc_units",
  },
  wonc_archival_metadata: {
    class_id: "wonc_archival_classes",
    document_id: "wonc_documents",
    process_id: "wonc_processes",
    rule_id: "wonc_retention_rules",
    unit_id: "wonc_units",
  },
  wonc_archival_reviews: {
    metadata_id: "wonc_archival_metadata",
    unit_id: "wonc_units",
  },
  wonc_archival_user_roles: {
    unit_id: "wonc_units",
  },
  wonc_audit_logs: {
    external: "wonc_units",
  },
  wonc_dashboard_insights_cache: {
    unit_id: "wonc_units",
  },
  wonc_disposition_batch_items: {
    batch_id: "wonc_disposition_batches",
    metadata_id: "wonc_archival_metadata",
  },
  wonc_disposition_batches: {
    unit_id: "wonc_units",
  },
  wonc_document_comments: {
    document_id: "wonc_documents",
  },
  wonc_document_versions: {
    document_id: "wonc_documents",
  },
  wonc_documents: {
    process_id: "wonc_processes",
    unit_id: "wonc_units",
  },
  wonc_external_invitations: {
    process_id: "wonc_processes",
    unit_id: "wonc_units",
  },
  wonc_invites: {
    unit_id: "wonc_units",
  },
  wonc_legacy_classification_queue: {
    metadata_id: "wonc_archival_metadata",
    suggested_class_id: "wonc_archival_classes",
  },
  wonc_meeting_participants: {
    meeting_id: "wonc_meetings",
  },
  wonc_meetings: {
    process_id: "wonc_processes",
    unit_id: "wonc_units",
  },
  wonc_messages: {
    reply_to_id: "wonc_messages",
  },
  wonc_preservation_events: {
    metadata_id: "wonc_archival_metadata",
  },
  wonc_process_links: {
    source_process_id: "wonc_processes",
    target_process_id: "wonc_processes",
  },
  wonc_process_participants: {
    process_id: "wonc_processes",
  },
  wonc_process_status_history: {
    process_id: "wonc_processes",
  },
  wonc_processes: {
    current_unit_id: "wonc_units",
    origin_unit_id: "wonc_units",
  },
  wonc_recollection_batch_items: {
    batch_id: "wonc_recollection_batches",
    metadata_id: "wonc_archival_metadata",
  },
  wonc_recollection_batches: {
    destination_unit_id: "wonc_units",
    origin_unit_id: "wonc_units",
  },
  wonc_retention_rule_versions: {
    rule_id: "wonc_retention_rules",
  },
  wonc_retention_rules: {
    class_id: "wonc_archival_classes",
    competent_unit_id: "wonc_units",
    schedule_id: "wonc_retention_schedules",
  },
  wonc_signature_delegations: {
    unit_id: "wonc_units",
  },
  wonc_signature_events: {
    participant_id: "wonc_signature_participants",
    request_id: "wonc_signature_requests",
  },
  wonc_signature_folder_items: {
    document_id: "wonc_documents",
    folder_id: "wonc_signature_folders",
    process_id: "wonc_processes",
    signature_request_id: "wonc_signature_requests",
  },
  wonc_signature_folder_signers: {
    folder_id: "wonc_signature_folders",
  },
  wonc_signature_folders: {
    unit_id: "wonc_units",
  },
  wonc_signature_participants: {
    request_id: "wonc_signature_requests",
  },
  wonc_signature_requests: {
    document_id: "wonc_documents",
    process_id: "wonc_processes",
  },
  wonc_task_comments: {
    task_id: "wonc_tasks",
  },
  wonc_tasks: {
    document_id: "wonc_documents",
    process_id: "wonc_processes",
    unit_id: "wonc_units",
  },
  wonc_tramitations: {
    from_unit_id: "wonc_units",
    process_id: "wonc_processes",
    to_unit_id: "wonc_units",
  },
  wonc_transfer_batch_items: {
    batch_id: "wonc_transfer_batches",
    metadata_id: "wonc_archival_metadata",
  },
  wonc_transfer_batches: {
    destination_unit_id: "wonc_units",
    origin_unit_id: "wonc_units",
  },
  wonc_units: {
    parent_id: "wonc_units",
  },
  wonc_user_units: {
    unit_id: "wonc_units",
  },
};
