from rest_framework import serializers
from django.contrib.auth import get_user_model
from dj_rest_auth.registration.serializers import RegisterSerializer as AuthRegisterSerializer
from .models import (
    Category, Product, ProductSize, MatchingOutfit, Order, OrderItem, Transaction, Cart, CartItem,
    ReturnRequest, ContactQuery, OrderItemShipmentProof, Address, ReturnPolicyConfig, StockReservation,
    OrderReturnRequest, OrderReturnRequestItem, InventoryAuditLog
)

User = get_user_model()

class ReturnPolicyConfigSerializer(serializers.ModelSerializer):
    class Meta:
        model = ReturnPolicyConfig
        fields = '__all__'

class AddressSerializer(serializers.ModelSerializer):
    class Meta:
        model = Address
        fields = '__all__'
        read_only_fields = ('user',)


class OrderItemShipmentProofSerializer(serializers.ModelSerializer):
    uploaded_by_admin_name = serializers.ReadOnlyField(source='uploaded_by_admin.username')

    class Meta:
        model = OrderItemShipmentProof
        fields = '__all__'

class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ('id', 'username', 'email', 'role')

class SuperAdminUserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ('id', 'username', 'email', 'role', 'date_joined')
        read_only_fields = ('date_joined',)

class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True)
    confirm_password = serializers.CharField(write_only=True)

    class Meta:
        model = User
        fields = ('username', 'email', 'password', 'confirm_password')

    def validate_email(self, value):
        # Prevent Google Auth vs Email Auth collisions
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError("An account with this email already exists.")
        return value

    def validate(self, data):
        if data.get('password') != data.get('confirm_password'):
            raise serializers.ValidationError({"confirm_password": "Passwords do not match."})
        return data

    def create(self, validated_data):
        # Remove confirm_password as create_user doesn't take it
        validated_data.pop('confirm_password', None)
        user = User.objects.create_user(
            username=validated_data['username'],
            email=validated_data.get('email', ''),
            password=validated_data['password'],
            role='customer'
        )
        return user

class AuthRegistrationSerializer(AuthRegisterSerializer):
    """/auth/registration/. The library only refuses an address once somebody has verified it."""
    def validate_email(self, email):
        email = super().validate_email(email)
        if User.objects.filter(email__iexact=email).exists():
            raise serializers.ValidationError("An account with this email already exists.")
        return email

class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = '__all__'

class ProductSizeSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductSize
        fields = ['id', 'size', 'quantity', 'price', 'weight', 'length', 'width', 'height']

class ProductSerializer(serializers.ModelSerializer):
    category_name = serializers.ReadOnlyField(source='category.name')
    variants = ProductSizeSerializer(many=True, required=False)
    linked_bottoms = serializers.SerializerMethodField()
    linked_shirts = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = '__all__'

    def to_representation(self, instance):
        data = super().to_representation(instance)
        # cost_price is a margin secret; only staff should see it.
        request = self.context.get('request')
        user = getattr(request, 'user', None)
        if not (user and user.is_authenticated and getattr(user, 'role', '') in ('admin', 'developer')):
            data.pop('cost_price', None)
        return data

    def get_linked_bottoms(self, obj):
        return [{'id': match.bottom.id, 'name': match.bottom.name} for match in obj.suggested_bottoms.all()]

    def get_linked_shirts(self, obj):
        return [{'id': match.shirt.id, 'name': match.shirt.name} for match in obj.suggested_for_shirts.all()]

    def create(self, validated_data):
        variants_data = validated_data.pop('variants', [])
        product = Product.objects.create(**validated_data)
        for variant_data in variants_data:
            ProductSize.objects.create(product=product, **variant_data)
        return product

    def update(self, instance, validated_data):
        variants_data = validated_data.pop('variants', None)

        # Update standard fields
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()

        # Update Variants if provided
        if variants_data is not None:
            instance.variants.all().delete()
            for variant_data in variants_data:
                ProductSize.objects.create(product=instance, **variant_data)
        
        return instance

class MatchingOutfitSerializer(serializers.ModelSerializer):
    shirt_details = ProductSerializer(source='shirt', read_only=True)
    bottom_details = ProductSerializer(source='bottom', read_only=True)

    class Meta:
        model = MatchingOutfit
        fields = '__all__'

class OrderItemSerializer(serializers.ModelSerializer):
    product_name = serializers.ReadOnlyField(source='product.name')
    product_image = serializers.ReadOnlyField(source='product.image.url')
    shipment_proofs = OrderItemShipmentProofSerializer(many=True, read_only=True)

    class Meta:
        model = OrderItem
        fields = ('id', 'product', 'product_name', 'product_image', 'quantity', 'price', 'size', 'shipment_proofs')

class ReturnRequestSerializer(serializers.ModelSerializer):
    class Meta:
        model = ReturnRequest
        fields = '__all__'

class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    user_username = serializers.ReadOnlyField(source='user.username')
    return_request = ReturnRequestSerializer(read_only=True)

    class Meta:
        model = Order
        fields = '__all__'

class TransactionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Transaction
        fields = '__all__'

class CartItemSerializer(serializers.ModelSerializer):
    product_details = ProductSerializer(source='product', read_only=True)
    total_price = serializers.ReadOnlyField()

    class Meta:
        model = CartItem
        fields = ('id', 'product', 'product_details', 'quantity', 'size', 'total_price')

class CartSerializer(serializers.ModelSerializer):
    items = CartItemSerializer(many=True, read_only=True)

    class Meta:
        model = Cart
        fields = ('id', 'items', 'created_at')

class ContactQuerySerializer(serializers.ModelSerializer):
    class Meta:
        model = ContactQuery
        # Anyone can post here, so the shop's own reply must not be settable.
        exclude = ('reply', 'replied_at')

class InventoryAuditLogSerializer(serializers.ModelSerializer):
    user_name = serializers.ReadOnlyField(source='user.username')
    product_name = serializers.ReadOnlyField(source='product.name')

    class Meta:
        model = InventoryAuditLog
        fields = '__all__'

class OrderReturnRequestItemSerializer(serializers.ModelSerializer):
    product_name = serializers.ReadOnlyField(source='order_item.product.name')
    product_image = serializers.SerializerMethodField()
    original_size = serializers.ReadOnlyField(source='order_item.size')
    price = serializers.ReadOnlyField(source='order_item.price')

    class Meta:
        model = OrderReturnRequestItem
        fields = '__all__'

    def get_product_image(self, obj):
        if obj.order_item and obj.order_item.product and obj.order_item.product.image:
            return obj.order_item.product.image.url
        return None

class OrderReturnRequestSerializer(serializers.ModelSerializer):
    items = OrderReturnRequestItemSerializer(many=True, read_only=True)
    order_date = serializers.ReadOnlyField(source='order.created_at')
    user_username = serializers.ReadOnlyField(source='user.username')

    class Meta:
        model = OrderReturnRequest
        fields = '__all__'

from .models import StockReservation
class StockReservationSerializer(serializers.ModelSerializer):
    class Meta:
        model = StockReservation
        fields = '__all__'
