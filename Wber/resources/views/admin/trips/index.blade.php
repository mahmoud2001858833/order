@push('plugin-scripts')
    <script src="https://cdn.datatables.net/1.11.5/js/jquery.dataTables.min.js"></script>
    <script src="https://cdn.datatables.net/1.11.5/js/dataTables.bootstrap5.min.js"></script>
    <script src="https://cdn.datatables.net/1.11.5/js/dataTables.responsive.min.js"></script>
@endpush

@push('plugin-styles')
    <link href="https://cdn.datatables.net/1.11.5/css/jquery.dataTables.min.css" rel="stylesheet" />
    <link href="https://cdn.datatables.net/1.11.5/css/responsive.dataTables.min.css" rel="stylesheet" />
@endpush

@extends('layouts.app')

@section('content')
<div class="table-responsive">
    <x-data-table
        title="{{ __('dashboard.trips.trips_management') }}"
        table-id="trips-table"
        fetch-url="{{ route('admin.trips.byStatus') }}{{ isset($status) && $status ? '?status=' . $status : '' }}"
        :columns="[
            __('dashboard.trips.id'),
            __('dashboard.trips.user_name'),
            __('dashboard.trips.driver_name'),
            __('dashboard.trips.status'),
            __('dashboard.trips.estimated_fare'),
            __('dashboard.trips.final_fare'),
            __('dashboard.trips.payment_status'),
            __('dashboard.trips.payment_method'),
            __('dashboard.trips.requested_at'),
            __('dashboard.trips.completed_at'),
            __('dashboard.trips.actions'),
        ]"
        :columns-config="[
            ['data' => 'id', 'name' => 'id'],
            ['data' => 'user_name', 'name' => 'user_name'],
            ['data' => 'driver_name', 'name' => 'driver_name'],
            ['data' => 'status', 'name' => 'status'],
            ['data' => 'estimated_fare', 'name' => 'estimated_fare'],
            ['data' => 'final_fare', 'name' => 'final_fare'],
            ['data' => 'payment_status', 'name' => 'payment_status'],
            ['data' => 'payment_method', 'name' => 'payment_method'],
            ['data' => 'requested_at', 'name' => 'requested_at'],
            ['data' => 'completed_at', 'name' => 'completed_at'],
            ['data' => 'actions', 'name' => 'actions', 'orderable' => false, 'searchable' => false],
        ]"
    />
</div>

<!-- Simple Driver Location Modal -->
<div class="modal fade" id="driverLocationModal" tabindex="-1" aria-labelledby="driverLocationModalLabel" aria-hidden="true">
    <div class="modal-dialog modal-lg">
        <div class="modal-content">
            <div class="modal-header bg-primary text-white">
                <h5 class="modal-title" id="driverLocationModalLabel">
                    <i class="material-icons-outlined me-2">location_on</i>
                    Driver Location
                </h5>
                <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <div class="modal-body p-0">
                <div id="driverInfo" class="p-3" style="display: none;">
                    <div class="row">
                        <div class="col-md-6">
                            <p><strong>Driver:</strong> <span id="driverName"></span></p>
                            <p><strong>Phone:</strong> <span id="driverPhone"></span></p>
                            <p><strong>Status:</strong> <span id="driverStatus" class="badge bg-success">Online</span></p>
                        </div>
                        <div class="col-md-6">
                            <p><strong>Trip ID:</strong> <span id="tripId"></span></p>
                            <p><strong>Distance to Pickup:</strong> <span id="distanceToPickup">-</span></p>
                        </div>
                    </div>
                </div>

                <div id="map" style="height: 400px;"></div>

                <div id="loadingMap" class="text-center p-5">
                    <div class="spinner-border text-primary" role="status">
                        <span class="visually-hidden">Loading...</span>
                    </div>
                    <p class="mt-3 text-muted">Loading map...</p>
                </div>
            </div>
            <div class="modal-footer">
                <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Close</button>
                <button type="button" class="btn btn-primary" id="refreshLocation">Refresh</button>
            </div>
        </div>
    </div>
</div>


<!-- Trip Detail Modal -->
<div class="modal fade" id="tripDetailModal" tabindex="-1" aria-labelledby="tripDetailModalLabel" aria-hidden="true">
    <div class="modal-dialog modal-xl">
        <div class="modal-content">
            <div class="modal-header bg-primary text-white">
                <h5 class="modal-title" id="tripDetailModalLabel">
                    <i class="material-icons-outlined me-2">info</i> {{ __('dashboard.trips.trip_details') }}
                </h5>
                <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <div class="modal-body">
                <!-- User Info -->
                <h6>{{ __('dashboard.trips.user_info') }}</h6>
                <p><strong>{{ __('dashboard.trips.name') }}:</strong> <span id="detailUserName"></span></p>
                <p><strong>{{ __('dashboard.trips.phone') }}:</strong> <span id="detailUserPhone"></span></p>
                <p><strong>{{ __('dashboard.trips.country') }}:</strong> <span id="detailUserCountry"></span></p>

                <hr>

                <!-- Driver Info -->
                <h6>{{ __('dashboard.trips.driver_info') }}</h6>
                <p><strong>{{ __('dashboard.trips.name') }}:</strong> <span id="detailDriverName"></span></p>
                <p><strong>{{ __('dashboard.trips.phone') }}:</strong> <span id="detailDriverPhone"></span></p>
                <p><strong>{{ __('dashboard.trips.country') }}:</strong> <span id="detailDriverCountry"></span></p>

                <hr>

                <!-- Trip Info -->
                <h6>{{ __('dashboard.trips.trip_info') }}</h6>
                <p><strong>{{ __('dashboard.trips.trip_id') }}:</strong> <span id="detailTripId"></span></p>
                <p><strong>{{ __('dashboard.trips.status') }}:</strong> <span id="detailTripStatus"></span></p>
                <p><strong>{{ __('dashboard.trips.estimated_fare') }}:</strong> <span id="detailTripEstimatedFare"></span></p>
                <p><strong>{{ __('dashboard.trips.final_fare') }}:</strong> <span id="detailTripFinalFare"></span></p>
                <p><strong>{{ __('dashboard.trips.requested_at') }}:</strong> <span id="detailTripRequestedAt"></span></p>
                <p><strong>{{ __('dashboard.trips.completed_at') }}:</strong> <span id="detailTripCompletedAt"></span></p>

                <hr>

                <!-- TripDetail Info -->
                <h6>{{ __('dashboard.trips.trip_detail_info') }}</h6>
                <p><strong>{{ __('dashboard.trips.distance') }}:</strong> <span id="detailDistance"></span></p>
                <p><strong>{{ __('dashboard.trips.duration') }}:</strong> <span id="detailDuration"></span></p>
                <p><strong>{{ __('dashboard.trips.user_note') }}:</strong> <span id="detailUserNote"></span></p>
                <p><strong>{{ __('dashboard.trips.driver_note') }}:</strong> <span id="detailDriverNote"></span></p>
                <p><strong>{{ __('dashboard.trips.user_rating') }}:</strong> <span id="detailUserRating"></span></p>
                <p><strong>{{ __('dashboard.trips.driver_rating') }}:</strong> <span id="detailDriverRating"></span></p>
            </div>
            <div class="modal-footer">
                <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">
                    <i class="material-icons-outlined me-1">close</i>{{ __('dashboard.trips.close') }}
                </button>
            </div>
        </div>
    </div>
</div>
@endsection

@push('data-table-scripts')
<script>
       $(document).on('TableReady', function() {
      
        $(document).on('click', '.show-trip-detail', function() {
            let tripId = $(this).data('trip-id');

            $.ajax({
                url: `/dashboard/admin/trips/${tripId}/detail`,
                method: 'GET',
                success: function(res) {
                    let trip = res.trip;
                    let tripDetail = res.tripDetail;

                    // User Info
                    $('#detailUserName').text(trip.user.name);
                    $('#detailUserPhone').text(trip.user.phone);
                    $('#detailUserCountry').text(trip.user.country.name);

                    // Driver Info
                    $('#detailDriverName').text(trip.driver.name);
                    $('#detailDriverPhone').text(trip.driver.phone);
                    $('#detailDriverCountry').text(trip.driver.country.name);

                    // Trip Info
                    $('#detailTripId').text(trip.id);
                    $('#detailTripStatus').text(trip.status);
                    $('#detailTripEstimatedFare').text(trip.estimated_fare);
                    $('#detailTripFinalFare').text(trip.final_fare);
                    $('#detailTripRequestedAt').text(trip.requested_at);
                    $('#detailTripCompletedAt').text(trip.completed_at);

                    // TripDetail Info
                    $('#detailDistance').text(tripDetail.distance_text);
                    $('#detailDuration').text(tripDetail.duration_text);
                    $('#detailUserNote').text(tripDetail.user_note || '-');
                    $('#detailDriverNote').text(tripDetail.driver_note || '-');
                    $('#detailUserRating').text(tripDetail.user_rating || '-');
                    $('#detailDriverRating').text(tripDetail.driver_rating || '-');
                },
                error: function(err) {
                    console.error(err);
                }
            });
        });
    });
</script>

    @if (request()->get('status') === 'in_progress')
        <!-- Google Maps API -->
        <script src="https://maps.googleapis.com/maps/api/js?key={{ env('GOOGLE_MAPS_API_KEY') }}&libraries=geometry"></script>

        <script>
            let map;
            let driverMarker;
            let pickupMarker;
            let dropoffMarker;

            $(document).ready(function() {
                // Show driver location
                $(document).on('click', '.show-driver-location', function() {
                    const tripId = $(this).data('trip-id');
                    loadDriverLocation(tripId);
                });

                // Refresh location
                $('#refreshLocation').on('click', function() {
                    const tripId = $('#tripId').text();
                    if (tripId) {
                        loadDriverLocation(tripId);
                    }
                });

                // Reset when modal closes
                $('#driverLocationModal').on('hidden.bs.modal', function() {
                    if (driverMarker) driverMarker.setMap(null);
                    if (pickupMarker) pickupMarker.setMap(null);
                    if (dropoffMarker) dropoffMarker.setMap(null);
                    map = null;
                });
            });

            function loadDriverLocation(tripId) {
                $('#loadingMap').show();
                $('#map').hide();
                $('#driverInfo').hide();
                
                $.ajax({
                    url: '{{ route('admin.trips.driver.location', ':id') }}'.replace(':id', tripId),
                    method: 'GET',
                    success: function(response) {
                        if (response.success) {
                            showDriverOnMap(response);
                        } else {
                            showError('Failed to load driver location');
                        }
                    },
                    error: function() {
                        showError('Error loading driver location');
                    }
                });
            }

            function showDriverOnMap(data) {
                const driver = data.driver;
                const trip = data.trip;
                const location = driver.location;

                // Update driver info
                $('#driverName').text(driver.name);
                $('#driverPhone').text(driver.phone);
                $('#tripId').text(trip.id);
                $('#driverInfo').show();

                // Create map if not exists
                if (!map) {
                    map = new google.maps.Map(document.getElementById('map'), {
                        zoom: 13,
                        center: { lat: parseFloat(location.lat), lng: parseFloat(location.lng) },
                        mapTypeId: 'roadmap'
                    });
                }

                // Clear existing markers
                if (driverMarker) driverMarker.setMap(null);
                if (pickupMarker) pickupMarker.setMap(null);
                if (dropoffMarker) dropoffMarker.setMap(null);

                // Create markers
                const driverLatLng = new google.maps.LatLng(parseFloat(location.lat), parseFloat(location.lng));
                const pickupLatLng = new google.maps.LatLng(parseFloat(trip.pickup_lat), parseFloat(trip.pickup_lng));
                const dropoffLatLng = new google.maps.LatLng(parseFloat(trip.dropoff_lat), parseFloat(trip.dropoff_lng));

                driverMarker = new google.maps.Marker({
                    position: driverLatLng,
                    map: map,
                    title: 'Driver: ' + driver.name,
                    icon: 'https://maps.google.com/mapfiles/ms/icons/blue-dot.png'
                });

                pickupMarker = new google.maps.Marker({
                    position: pickupLatLng,
                    map: map,
                    title: 'Pickup Point',
                    icon: 'https://maps.google.com/mapfiles/ms/icons/green-dot.png'
                });

                dropoffMarker = new google.maps.Marker({
                    position: dropoffLatLng,
                    map: map,
                    title: 'Dropoff Point',
                    icon: 'https://maps.google.com/mapfiles/ms/icons/red-dot.png'
                });

                // Fit map to show all markers
                const bounds = new google.maps.LatLngBounds();
                bounds.extend(driverLatLng);
                bounds.extend(pickupLatLng);
                bounds.extend(dropoffLatLng);
                map.fitBounds(bounds);

                // Calculate distance
                const distance = google.maps.geometry.spherical.computeDistanceBetween(driverLatLng, pickupLatLng);
                $('#distanceToPickup').text((distance / 1000).toFixed(2) + ' km');

                // Show map
                $('#loadingMap').hide();
                $('#map').show();
            }

            function showError(message) {
                $('#loadingMap').hide();
                $('#map').html(`
                    <div class="alert alert-danger text-center m-4">
                        <i class="material-icons-outlined">error</i>
                        <h5>Error</h5>
                        <p>${message}</p>
                    </div>
                `).show();
            }
        </script>
    @endif
@endpush